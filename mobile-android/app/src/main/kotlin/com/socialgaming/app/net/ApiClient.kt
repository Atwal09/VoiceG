package com.socialgaming.app.net

import com.socialgaming.app.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

/**
 * Lightweight OkHttp REST client for auth, rooms, gifts, wallet ledger, and games catalog.
 */
class ApiClient(
    private val baseUrl: String = BuildConfig.API_BASE_URL,
) {
    private val jsonMedia = "application/json; charset=utf-8".toMediaType()
    private val http = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()

    var accessToken: String? = null

    suspend fun get(path: String): String = withContext(Dispatchers.IO) {
        val builder = Request.Builder().url("$baseUrl$path").get()
        accessToken?.let { builder.header("Authorization", "Bearer $it") }
        http.newCall(builder.build()).execute().use { resp ->
            resp.body?.string().orEmpty()
        }
    }

    suspend fun post(path: String, jsonBody: String, idempotencyKey: String? = null): String =
        withContext(Dispatchers.IO) {
            val builder = Request.Builder()
                .url("$baseUrl$path")
                .post(jsonBody.toRequestBody(jsonMedia))
            accessToken?.let { builder.header("Authorization", "Bearer $it") }
            idempotencyKey?.let { builder.header("Idempotency-Key", it) }
            http.newCall(builder.build()).execute().use { resp ->
                resp.body?.string().orEmpty()
            }
        }
}
