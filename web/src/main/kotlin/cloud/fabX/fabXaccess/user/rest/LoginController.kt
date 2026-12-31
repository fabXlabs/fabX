package cloud.fabX.fabXaccess.user.rest

import arrow.core.Either
import arrow.core.flatMap
import arrow.core.left
import arrow.core.right
import cloud.fabX.fabXaccess.common.model.Error
import cloud.fabX.fabXaccess.common.model.SessionId
import cloud.fabX.fabXaccess.common.model.UserId
import cloud.fabX.fabXaccess.common.model.newCorrelationId
import cloud.fabX.fabXaccess.common.rest.handleError
import cloud.fabX.fabXaccess.common.rest.readBody
import cloud.fabX.fabXaccess.common.rest.respondWithErrorHandler
import cloud.fabX.fabXaccess.user.application.WebauthnIdentityService
import com.auth0.jwt.JWT
import com.auth0.jwt.algorithms.Algorithm
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.principal
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.RoutingCall
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.route
import io.ktor.server.util.toGMTDate
import io.ktor.util.date.toJvmDate
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Clock
import kotlin.time.ExperimentalTime
import kotlin.time.toJavaInstant
import kotlin.uuid.Uuid
import kotlinx.serialization.Serializable

@OptIn(ExperimentalTime::class)
class LoginController(
    private val webauthnIdentityService: WebauthnIdentityService,
    private val clock: Clock,
    private val jwtIssuer: String,
    private val jwtAudience: String,
    private val jwtHMAC256Secret: String,
    private val cookieDomain: String,
    private val cookiePath: String
) {

    private fun createJwt(userId: UserId): String =
        JWT.create()
            .withIssuer(jwtIssuer)
            .withAudience(jwtAudience)
            .withSubject(userId.serialize())
            .withExpiresAt(clock.now().plus(1.hours).toJavaInstant().toGMTDate().toJvmDate())
            .sign(Algorithm.HMAC256(jwtHMAC256Secret))

    private fun RoutingCall.appendCookie(token: String) =
        this.response.cookies.append(
            "FABX_AUTH",
            token,
            maxAge = 55.minutes.inWholeSeconds,
            domain = cookieDomain,
            path = cookiePath,
            // sets secure to true when not developing on localhost
            secure = cookieDomain.isNotEmpty(),
            httpOnly = true
        )

    private suspend fun RoutingCall.respondWithToken(userId: UserId) {
        val token = createJwt(userId)

        val setCookie = this.queryParameters["cookie"]

        if (setCookie != null && setCookie == "true") {
            this.appendCookie(token)
            this.respond(HttpStatusCode.NoContent)
        } else {
            this.respond(TokenResponse(token))
        }
    }

    private fun readUserIdFromBytes(bytes: ByteArray): Either<Error, UserId> {
        return try {
            UserId(Uuid.fromByteArray(bytes)).right()
        } catch (_: IllegalArgumentException) {
            Error.UserIdInvalid(
                "UserId is invalid.",
                bytes.toHexString(),
                null
            ).left()
        }
    }

    val routes: Route.() -> Unit = {
        route("/login") {
            get("") {
                call.principal<UserPrincipal>()?.let { userPrincipal ->
                    if (userPrincipal.authenticationMethod == AuthenticationMethod.BASIC) {
                        call.respondWithToken(userPrincipal.asMember().userId)
                    } else {
                        call.respond(HttpStatusCode.Forbidden)
                    }
                }
                call.principal<ErrorPrincipal>()?.let { errorPrincipal ->
                    call.handleError(errorPrincipal.error)
                }
                call.handleError(Error.NotAuthenticated("Required authentication not found."))
            }
        }
    }

    val routesWebauthn: Route.() -> Unit = {
        route("/webauthn") {
            post("/get-options") {
                readBody<AnonymousWebauthnLoginDetails>()
                    ?.let {
                        call.respondWithErrorHandler(
                            webauthnIdentityService.getAuthenticationOptions(SessionId(it.session))
                                .map { loginDetails ->
                                    AnonymousWebauthnLoginResponse(
                                        loginDetails.rpId,
                                        loginDetails.challenge
                                    )
                                }
                        )
                    }
            }
            post("/verify") {
                readBody<AnonymousWebauthnResponseDetails>()
                    ?.let {
                        readUserIdFromBytes(it.userId)
                            .flatMap { userId ->
                                webauthnIdentityService.verify(
                                    newCorrelationId(),
                                    SessionId(it.session),
                                    userId,
                                    it.credentialId,
                                    it.authenticatorData,
                                    it.clientDataJSON,
                                    it.signature
                                )
                            }
                        .fold(
                            { call.handleError(it) },
                            { call.respondWithToken(it) }
                        )
                    }
            }
            post("/login") {
                readBody<WebauthnLoginDetails>()
                    ?.let {
                        call.respondWithErrorHandler(
                            webauthnIdentityService.getLoginUserDetails(it.username)
                                .map { userLoginDetails ->
                                    WebauthnLoginResponse(
                                        userLoginDetails.userId.serialize(),
                                        userLoginDetails.challenge,
                                        userLoginDetails.credentialIds
                                    )
                                }
                        )
                    }
            }
            post("/response") {
                readBody<WebauthnResponseDetails>()
                    ?.let {
                        val userId = UserId.fromString(it.userId)

                        webauthnIdentityService.parseAndValidateAuthentication(
                            newCorrelationId(),
                            userId,
                            it.credentialId,
                            it.authenticatorData,
                            it.clientDataJSON,
                            it.signature
                        ).fold(
                            { call.handleError(it) },
                            { call.respondWithToken(it) }
                        )
                    }
            }
        }
    }
}

@Serializable
data class TokenResponse(val token: String)
