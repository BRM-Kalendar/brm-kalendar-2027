"""Private editor reports. Only encrypted batches are written to the public feed branch."""

import base64
import hashlib
import html
import imaplib
import json
import os
import re
import smtplib
import ssl
from email.message import EmailMessage
from urllib.parse import urlsplit

from cryptography.fernet import Fernet


def digest(value):
    return hashlib.sha256(
        json.dumps(
            value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
        ).encode()
    ).hexdigest()


def configured():
    return bool(os.getenv("BRM_MAIL_USER") and os.getenv("BRM_MAIL_PASSWORD"))


def cipher():
    secret = os.environ.get("BRM_REPORT_KEY") or os.environ["BRM_MAIL_PASSWORD"]
    return Fernet(
        base64.urlsafe_b64encode(
            hashlib.sha256(("brm-result-report-v1:" + secret).encode()).digest()
        )
    )


def queue(state, findings):
    if findings:
        ordered = sorted(findings, key=lambda f: f["id"])
        key = digest([r["id"] for r in ordered])
        state["outbox"].setdefault(
            key,
            cipher().encrypt(json.dumps(ordered, ensure_ascii=False).encode()).decode(),
        )


def message(rows, key, user, recipient):
    msg = EmailMessage()
    msg["From"] = user
    msg["To"] = recipient
    msg["Subject"] = f"Randonneur Kalendar · homologacije ({len(rows)})"
    msg["Message-ID"] = f'<brm-{key}@{user.split("@")[-1]}>'
    columns = ("Brevet", "Vozač", "Za provjeru", "U aplikaciji", "U izvoru")
    fields = ("event", "name", "reason", "old", "new")
    body = []
    plain = []
    for r in rows:
        body.append(
            "<tr>"
            + "".join(
                "<td>" + html.escape(str(r.get(k) or "—")) + "</td>" for k in fields
            )
            + "<td>"
            + (
                '<a href="' + html.escape(r["url"], quote=True) + '">Otvori izvor</a>'
                if urlsplit(r["url"]).scheme == "https"
                else "—"
            )
            + "</td></tr>"
        )
        plain.append(" · ".join(str(r.get(k) or "—") for k in fields) + "\n" + r["url"])
    msg.set_content("\n\n".join(plain))
    msg.add_alternative(
        '<html lang="hr"><meta charset="utf-8"><h2>Provjera homologacija</h2><table border="1" cellpadding="6" cellspacing="0"><tr>'
        + "".join("<th>" + c + "</th>" for c in (*columns, "Izvor"))
        + "</tr>"
        + "".join(body)
        + "</table></html>",
        subtype="html",
    )
    decisions = {}
    for r in rows:
        decisions.setdefault(r["eventId"], {"accepted": []})["accepted"].append(r["id"])
    msg.add_attachment(
        json.dumps(decisions, ensure_ascii=False, indent=2).encode(),
        maintype="application",
        subtype="json",
        filename="urednicke-odluke.json",
    )
    return msg


def deliver(state):
    if not state["outbox"]:
        return
    user = os.environ["BRM_MAIL_USER"]
    recipient = os.getenv("BRM_MAIL_TO") or user
    secret = os.environ["BRM_MAIL_PASSWORD"]
    ctx = ssl.create_default_context()
    # Gmail records SMTP submissions in Sent. Recover an accepted batch after a failed state push.
    with imaplib.IMAP4_SSL(
        "imap.gmail.com", ssl_context=ctx, timeout=30
    ) as inbox, smtplib.SMTP_SSL(
        "smtp.gmail.com", 465, context=ctx, timeout=30
    ) as smtp:
        inbox.login(user, secret)
        smtp.login(user, secret)
        status, folders = inbox.list()
        sent = next((x for x in folders or [] if x and b"\\Sent" in x), None)
        if status != "OK" or not sent:
            raise ValueError("Nedostupan Gmail pretinac poslanih poruka")
        folder = re.search(rb' ("[^"]+"|[^ ]+)$', sent).group(1).decode("ascii")
        if inbox.select(folder, readonly=True)[0] != "OK":
            raise ValueError("Nedostupna poslana pošta")
        for key, encrypted in list(state["outbox"].items()):
            rows = json.loads(cipher().decrypt(encrypted.encode()))
            msg = message(rows, key, user, recipient)
            status, ids = inbox.search(
                None, "HEADER", "Message-ID", '"' + msg["Message-ID"] + '"'
            )
            if status != "OK":
                raise ValueError("Provjera prethodne isporuke nije uspjela")
            if not ids[0]:
                smtp.send_message(msg)
            del state["outbox"][key]
