import uuid

ACTIVE_SESSIONS = {}


def create_session(username):
    """Creates a new session token for a user."""
    session_id = str(uuid.uuid4())
    ACTIVE_SESSIONS[session_id] = username
    return session_id


def destroy_session(session_id):
    """Removes a session token."""
    ACTIVE_SESSIONS.pop(session_id, None)


def get_session_user(session_id):
    """Returns the username associated with a session."""
    return ACTIVE_SESSIONS.get(session_id)


def is_valid_session(session_id):
    """Checks whether a session is still active."""
    return session_id in ACTIVE_SESSIONS
