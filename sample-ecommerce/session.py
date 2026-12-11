import uuid

ACTIVE_SESSIONS = {}


def create_session(username):
    session_id = str(uuid.uuid4())
    ACTIVE_SESSIONS[session_id] = username
    return session_id


def destroy_session(session_id):
    ACTIVE_SESSIONS.pop(session_id, None)


def get_session_user(session_id):
    return ACTIVE_SESSIONS.get(session_id)


def is_valid_session(session_id):
    return session_id in ACTIVE_SESSIONS


def list_active_sessions():
    return list(ACTIVE_SESSIONS.keys())
