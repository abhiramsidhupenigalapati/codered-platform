from session import get_session_user


def send_confirmation(session_id, order_id, product_name):
    username = get_session_user(session_id)
    if username:
        message = build_message(username, order_id, product_name)
        deliver_notification(username, message)


def send_cancellation(session_id, order_id):
    username = get_session_user(session_id)
    if username:
        message = f"Your order #{order_id} has been cancelled."
        deliver_notification(username, message)


def build_message(username, order_id, product_name):
    return (
        f"Hi {username}, your order #{order_id} "
        f"for {product_name} has been confirmed!"
    )


def deliver_notification(username, message):
    print(f"[EMAIL to {username}]: {message}")


def send_low_stock_alert(product_id, remaining):
    message = f"Low stock alert: {product_id} has only {remaining} units left."
    deliver_notification("admin", message)
