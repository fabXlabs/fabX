package cloud.fabX.fabXaccess.common.model

import kotlinx.serialization.Serializable

/**
 * Technical (artificial) ID of an anonymous User session.
 */
@Serializable
data class SessionId(
    val value: String
) {
    fun serialize(): String {
        return value
    }
}
