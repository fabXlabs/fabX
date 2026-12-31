package cloud.fabX.fabXaccess.user.model

import arrow.core.Either
import cloud.fabX.fabXaccess.common.model.Error
import cloud.fabX.fabXaccess.common.model.SessionId
import cloud.fabX.fabXaccess.common.model.UserId

/**
 * Stores a single-use webauthn challenge per user or per session.
 */
interface WebauthnRepository {
    /**
     * Stores a challenge for the session defined by the given id.
     */
    suspend fun storeChallenge(sessionId: SessionId, challenge: ByteArray)

    /**
     * Stores the challenge for the user defined by the given id.
     */
    suspend fun storeChallenge(userId: UserId, challenge: ByteArray)

    /**
     * Deletes and returns the challenge for the session defined by the given id.
     */
    suspend fun getChallenge(sessionId: SessionId): Either<Error, ByteArray>

    /**
     * Deletes and returns the challenge for the user defined by the given id.
     */
    suspend fun getChallenge(userId: UserId): Either<Error, ByteArray>
}