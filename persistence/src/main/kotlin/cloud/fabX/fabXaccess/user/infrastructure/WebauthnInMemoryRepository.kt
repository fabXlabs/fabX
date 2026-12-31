package cloud.fabX.fabXaccess.user.infrastructure

import arrow.core.Either
import arrow.core.toOption
import cloud.fabX.fabXaccess.common.model.Error
import cloud.fabX.fabXaccess.common.model.SessionId
import cloud.fabX.fabXaccess.common.model.UserId
import cloud.fabX.fabXaccess.user.model.WebauthnRepository

class WebauthnInMemoryRepository : WebauthnRepository {
    private val identifiedData = mutableMapOf<UserId, ByteArray>()
    private val anonymousData = mutableMapOf<SessionId, ByteArray>()
    
    override suspend fun storeChallenge(sessionId: SessionId, challenge: ByteArray) {
        anonymousData[sessionId] = challenge
    }

    override suspend fun storeChallenge(userId: UserId, challenge: ByteArray) {
        identifiedData[userId] = challenge
    }

    override suspend fun getChallenge(sessionId: SessionId): Either<Error, ByteArray> {
        return anonymousData.remove(sessionId)
            .toOption()
            .toEither {
                Error.AnonymousChallengeNotFound(
                    "Challenge not found for $sessionId.",
                    sessionId
                )
            }
    }

    override suspend fun getChallenge(userId: UserId): Either<Error, ByteArray> {
        return identifiedData.remove(userId)
            .toOption()
            .toEither {
                Error.ChallengeNotFound(
                    "Challenge not found for $userId.",
                    userId
                )
            }
    }
}