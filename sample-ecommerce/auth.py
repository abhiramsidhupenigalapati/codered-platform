from database import get_user
from session import create_session


def login(username, password):
    user = get_user(username, password)
    if user:
        session_id = create_session(username)
        print(f"Login successful for {username}")
        return session_id
    print("Login failed")
    return None


def logout(session_id):
    from session import destroy_session
    destroy_session(session_id)
    print("Logged out successfully")
