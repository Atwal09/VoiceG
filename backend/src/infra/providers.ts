import { Injectable, Logger } from '@nestjs/common';

/**
 * SMS OTP Provider abstraction.
 * Activate Twilio / MSG91 / regional gateway by setting SMS_PROVIDER_API_KEY (+ URL/FROM).
 */
@Injectable()
export class SmsProvider {
  private readonly logger = new Logger(SmsProvider.name);

  async sendOtp(phoneE164: string, code: string): Promise<{ provider: string; delivered: boolean }> {
    const apiKey = process.env.SMS_PROVIDER_API_KEY;
    const endpoint = process.env.SMS_PROVIDER_URL;
    if (!apiKey || !endpoint) {
      this.logger.warn(`SMS provider credentials missing; OTP prepared for ${phoneE164}`);
      return { provider: 'unconfigured', delivered: false };
    }
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        to: phoneE164,
        from: process.env.SMS_SENDER_ID ?? 'SGP',
        message: `Your verification code is ${code}. Valid for 5 minutes.`,
      }),
    });
    return { provider: 'http_sms', delivered: resp.ok };
  }
}

/**
 * Transactional Email Provider abstraction (Resend / SendGrid / Mailgun HTTP API).
 */
@Injectable()
export class EmailProvider {
  private readonly logger = new Logger(EmailProvider.name);

  async sendMail(to: string, subject: string, html: string): Promise<{ provider: string; delivered: boolean }> {
    const apiKey = process.env.EMAIL_PROVIDER_API_KEY;
    const endpoint = process.env.EMAIL_PROVIDER_URL ?? 'https://api.resend.com/emails';
    if (!apiKey) {
      this.logger.warn(`Email provider key missing; email skipped for ${to} (${subject})`);
      return { provider: 'unconfigured', delivered: false };
    }
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? 'no-reply@example.com',
        to: [to],
        subject,
        html,
      }),
    });
    return { provider: 'http_email', delivered: resp.ok };
  }
}

/**
 * Firebase Cloud Messaging (HTTP v1) Push Provider abstraction.
 */
@Injectable()
export class FcmProvider {
  private readonly logger = new Logger(FcmProvider.name);

  async sendPush(
    deviceToken: string,
    title: string,
    body: string,
    data: Record<string, string> = {},
  ): Promise<{ provider: string; delivered: boolean }> {
    const projectId = process.env.FCM_PROJECT_ID;
    const accessToken = process.env.FCM_OAUTH_ACCESS_TOKEN;
    if (!projectId || !accessToken) {
      this.logger.warn(`FCM credentials missing; push queued/skipped for ${title}`);
      return { provider: 'unconfigured', delivered: false };
    }
    const resp = await fetch(
      `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message: {
            token: deviceToken,
            notification: { title, body },
            data,
          },
        }),
      },
    );
    return { provider: 'fcm_v1', delivered: resp.ok };
  }
}

/**
 * Payment Verification Provider abstraction (Google Play Billing / Apple IAP / Gateways).
 * Intentionally inactive until PAYMENTS_ENABLED=true in the final phase.
 */
@Injectable()
export class PaymentProvider {
  isEnabled(): boolean {
    return process.env.PAYMENTS_ENABLED === 'true';
  }

  async verifyPurchase(input: {
    provider: 'google_play' | 'apple_iap' | 'web_gateway';
    receiptToken: string;
    productId: string;
  }): Promise<{ verified: boolean; reason: string; providerTxnId?: string }> {
    if (!this.isEnabled()) {
      return {
        verified: false,
        reason: 'PAYMENTS_DISABLED_UNTIL_LAUNCH',
      };
    }
    // Ready for real Google Play Developer API / App Store Server API verification call
    const endpoint = process.env.PAYMENT_VERIFIER_URL;
    const apiKey = process.env.PAYMENT_VERIFIER_API_KEY;
    if (!endpoint || !apiKey) {
      return { verified: false, reason: 'PAYMENT_CREDENTIALS_MISSING' };
    }
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(input),
    });
    if (!resp.ok) {
      return { verified: false, reason: `VERIFIER_HTTP_${resp.status}` };
    }
    const data = (await resp.json()) as { verified?: boolean; transactionId?: string };
    return {
      verified: Boolean(data.verified),
      reason: data.verified ? 'VERIFIED' : 'REJECTED',
      providerTxnId: data.transactionId,
    };
  }
}
