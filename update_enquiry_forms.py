
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parent

FILES = [
    "index.html",
    "contact.html",
    "digital-marketing-course.html",
    "internship.html",
    "lead-popup.js",
    "admin.html"
]

PHONE_REGEX = r"/^\+[1-9]\d{6,14}$/"
EMAIL_REGEX = r"/^[^\s@]+@[^\s@]+\.[^\s@]+$/"

PHONE_NORMALIZE = r".replace(/[\s()-]/g, '')"

WA_FIELDS = """
const waFields = (contact) => {
    const phone = String(contact || '')
        .replace(/[\\s()-]/g, '');

    const valid = /^\\+[1-9]\\d{6,14}$/.test(phone);
    const digits = valid ? phone.slice(1) : '';

    return {
        whatsapp: digits,
        whatsapp_link: valid
            ? 'https://wa.me/' + digits
            : ''
    };
};
""".strip()


def replace_required(text, old, new):
    if old not in text:
        raise ValueError("Expected code not found: " + old[:100])

    return text.replace(old, new, 1)


def country_field(prefix, css_class="c-field"):
    return f"""
    <div class="{css_class}">
        <label for="{prefix}-country">
            Country <i>*</i>
        </label>

        <input
            type="text"
            id="{prefix}-country"
            name="country"
            placeholder="e.g., Malaysia"
            autocomplete="country-name"
            maxlength="100"
            required
        >
    </div>
    """


def update_common(text):

    text, count = re.subn(
        r"const waFields = \(c\) => \{[^\n]+\};",
        lambda match: WA_FIELDS,
        text
    )

    if count != 1:
        raise ValueError("WhatsApp helper not found")

    text = text.replace(
        "e.g., 98765 43210",
        "e.g., +60 123456789"
    )

    text = text.replace(
        "India code added",
        "International country code"
    )

    return text


def update_homepage(text):

    text = update_common(text)

    phone_input = next(
        line for line in text.splitlines()
        if 'id="eq-contact"' in line
    )

    style = re.search(
        r'style="[^"]+"',
        phone_input
    ).group(0)

    new_fields = f"""
    <input
        type="email"
        id="eq-email"
        placeholder="Email Address (Required)"
        aria-label="Email address"
        autocomplete="email"
        required
        {style}
    >

    <input
        type="text"
        id="eq-country"
        placeholder="Country (Required)"
        aria-label="Country"
        autocomplete="country-name"
        maxlength="100"
        required
        {style}
    >
    """

    text = replace_required(
        text,
        phone_input,
        phone_input.replace(
            "WhatsApp / Phone Number",
            "Phone Number with Country Code"
        ) + new_fields
    )

    marker = "// Active form listener setup"

    before, active = text.split(marker, 1)

    active = replace_required(
        active,
        "const leadContact = document.getElementById('eq-contact').value;",
        """
        const leadContact = document
            .getElementById('eq-contact')
            .value.trim()
            .replace(/[\\s()-]/g, '');

        const leadEmail = document
            .getElementById('eq-email')
            .value.trim();

        const leadCountry = document
            .getElementById('eq-country')
            .value.trim();
        """
    )

    active = replace_required(
        active,
        r"if (leadContact.replace(/\D/g, '').length < 10)",
        f"""if (
            !{PHONE_REGEX}.test(leadContact) ||
            !{EMAIL_REGEX}.test(leadEmail) ||
            !leadCountry
        )"""
    )

    active = replace_required(
        active,
        "Please enter a valid WhatsApp / phone number (at least 10 digits).",
        "Enter a valid email, country and phone number with international country code."
    )

    active = replace_required(
        active,
        "contact: leadContact,",
        """
        contact: leadContact,
        email: leadEmail,
        country: leadCountry,
        source: "Homepage",
        """
    )

    active = replace_required(
        active,
        "await pushWhatsAppNotification(leadName, leadContact, leadService, leadBudget);",
        """
        await pushWhatsAppNotification(
            leadName,
            leadContact,
            leadService,
            leadBudget,
            leadEmail,
            leadCountry
        );
        """
    )

    before = replace_required(
        before,
        "async function pushWhatsAppNotification(name, contact, service, budget)",
        """
        async function pushWhatsAppNotification(
            name, contact, service, budget, email, country
        )
        """
    )

    before = replace_required(
        before,
        "contact: contact,",
        """
        contact: contact,
        email: email,
        country: country,
        """
    )

    active = replace_required(
        active,
        'btn.textContent = "SENDING...";',
        'btn.disabled = true;\n'
        'btn.textContent = "SENDING...";'
    )

    active = replace_required(
        active,
        'btn.textContent = "SUBMIT ENQUIRY";',
        'btn.disabled = false;\n'
        'btn.textContent = "SUBMIT ENQUIRY";'
    )

    return before + marker + active


def update_standard_form(text, prefix, filename):

    text = update_common(text)

    text = replace_required(
        text,
        f'for="{prefix}-email">Email</label>',
        f'for="{prefix}-email">Email Address <i>*</i></label>'
    )

    pattern = (
        rf'(<input[^>]*id="{prefix}-email"[^>]*'
        r'autocomplete="email")>'
    )

    text, count = re.subn(
        pattern,
        r'\1 required>',
        text,
        count=1
    )

    if count != 1:
        raise ValueError("Email input not found")

    start = text.index(f'id="{prefix}-email"')
    end = text.index("</div>", start) + len("</div>")

    text = (
        text[:end]
        + country_field(prefix)
        + text[end:]
    )

    text = text.replace(
        "Phone / WhatsApp <i>*</i>",
        "Phone / WhatsApp (with country code) <i>*</i>",
        1
    )

    pattern = (
        rf"(const contact\s*=\s*document.getElementById"
        rf"\('{prefix}-contact'\)\.value\.trim\(\));"
    )

    replacement = (
        PHONE_NORMALIZE + ";\n"
        f"const country = document.getElementById("
        f"'{prefix}-country').value.trim();"
    )

    text, count = re.subn(
        pattern,
        lambda m: m.group(1) + replacement,
        text,
        count=1
    )

    if count != 1:
        raise ValueError("Phone submission code not found")

    text = replace_required(
        text,
        "!name || !contact ||",
        "!name || !contact || !country ||"
    )

    if filename == "contact.html":

        text = replace_required(
            text,
            "if (digits.length < 10)",
            f"if (!{PHONE_REGEX}.test(contact))"
        )

        text = replace_required(
            text,
            "{ name, contact, service, budget, email, message }",
            "{ name, contact, service, budget, email, country, message }"
        )

    else:

        text = replace_required(
            text,
            r"if (contact.replace(/\D/g, '').length < 10)",
            f"if (!{PHONE_REGEX}.test(contact))"
        )

        text = replace_required(
            text,
            "name, contact, email, message,",
            "name, contact, email, country, message,"
        )

    text = replace_required(
        text,
        "if (email && !",
        "if (!email || !"
    )

    text = text.replace(
        "Please enter a valid phone number (at least 10 digits).",
        "Enter a valid phone number beginning with + and your country code."
    )

    text = text.replace(
        "Please fill in your name, phone/WhatsApp",
        "Please fill in your country, name, phone/WhatsApp"
    )

    return text


def update_popup(text):

    text = update_common(text)

    text = replace_required(
        text,
        "Email (optional)",
        "Email Address <i>*</i>"
    )

    text = replace_required(
        text,
        'autocomplete="email"></div>',
        'autocomplete="email" required></div>'
        + country_field("mr-lp", "mr-lp-field")
    )

    text = replace_required(
        text,
        'autocomplete="tel"></div>',
        'autocomplete="tel" required></div>'
    )

    text = replace_required(
        text,
        "WhatsApp Number <i>*</i>",
        "Phone / WhatsApp (with country code) <i>*</i>"
    )

    text = replace_required(
        text,
        "const contact = $('mr-lp-contact').value.trim();",
        """
        const contact = $('mr-lp-contact')
            .value.trim()
            .replace(/[\\s()-]/g, '');

        const country = $('mr-lp-country').value.trim();
        """
    )

    text = replace_required(
        text,
        "!name || !contact || !heardFrom",
        "!name || !contact || !country || !heardFrom"
    )

    text, count = re.subn(
        r"const isPhone = [^\n]+;",
        lambda m: f"const isPhone = {PHONE_REGEX}.test(contact);",
        text,
        count=1
    )

    if count != 1:
        raise ValueError("Popup phone validation not found")

    text = replace_required(
        text,
        "if (email && !",
        "if (!email || !"
    )

    text = text.replace(
        "Enter a valid WhatsApp number (10+ digits).",
        "Enter a phone number beginning with + and country code."
    )

    text = text.replace(
        "Enter a valid email address or leave it empty.",
        "Enter a valid email address."
    )

    text = replace_required(
        text,
        "{ name, contact, email, service,",
        "{ name, contact, email, country, service,"
    )

    # Remove duplicated Meta Pixel Lead event.
    text = re.sub(
        r"(if \(typeof fbq === 'function'\) fbq\('track', 'Lead'\);)\s*\1",
        r"\1",
        text
    )

    return text


def update_admin(text):

    text = replace_required(
        text,
        "<th>Contact</th>",
        """
        <th>Phone Number</th>
        <th>Email Address</th>
        <th>Country</th>
        <th>Contact Options</th>
        """
    )

    text = text.replace(
        'colspan="9"',
        'colspan="12"'
    )

    contact_actions = r"""
    function contactActions(data) {

        const phone = String(data.contact || '')
            .trim()
            .replace(/[\s()-]/g, '');

        const email = String(data.email || '').trim();

        const validPhone = /^\+[1-9]\d{6,14}$/.test(phone);

        const validEmail =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        const buttonStyle =
            'display:inline-block;' +
            'padding:7px 10px;' +
            'margin:3px;' +
            'border-radius:5px;' +
            'color:#fff;' +
            'text-decoration:none;' +
            'font-size:12px;';

        let buttons = '';

        if (validPhone) {

            buttons += `
                <a href="tel:${phone}"
                   style="${buttonStyle}background:#2563eb;">
                    Call
                </a>

                <a href="https://wa.me/${phone.slice(1)}"
                   target="_blank"
                   rel="noopener noreferrer"
                   style="${buttonStyle}background:#15803d;">
                    WhatsApp
                </a>
            `;
        }

        if (validEmail) {

            buttons += `
                <a href="mailto:${esc(encodeURIComponent(email))}"
                   style="${buttonStyle}background:#9333ea;">
                    Email
                </a>
            `;
        }

        return buttons || 'Contact unavailable';
    }
    """

    text = replace_required(
        text,
        "    function fetchData() {",
        contact_actions + "\n    function fetchData() {"
    )

    text = replace_required(
        text,
        "<td>${esc(data.contact)}</td>",
        """
        <td>${esc(data.contact || 'Not provided')}</td>
        <td>${esc(data.email || 'Not provided')}</td>
        <td>${esc(data.country || 'Not provided')}</td>
        <td>${contactActions(data)}</td>
        """
    )

    return text


def main():

    print("Checking Marketer Raja website files...")

    updated = {}

    # Prepare all changes before writing any file.
    for filename in FILES:

        path = ROOT / filename

        if not path.exists():
            raise FileNotFoundError(filename)

        original = path.read_text(encoding="utf-8")

        if filename == "index.html":
            result = update_homepage(original)

        elif filename == "contact.html":
            result = update_standard_form(
                original, "ct", filename
            )

        elif filename in (
            "digital-marketing-course.html",
            "internship.html"
        ):
            result = update_standard_form(
                original, "cf", filename
            )

        elif filename == "lead-popup.js":
            result = update_popup(original)

        elif filename == "admin.html":
            result = update_admin(original)

        updated[filename] = result

        print("Prepared:", filename)

    backup = ROOT / "enquiry_backup"

    if backup.exists():
        raise FileExistsError(
            "Backup already exists. Check whether "
            "the update has already been applied."
        )

    backup.mkdir()

    for filename in FILES:
        shutil.copy2(ROOT / filename, backup / filename)

    for filename, content in updated.items():

        (ROOT / filename).write_text(
            content,
            encoding="utf-8"
        )

        print("Updated:", filename)

    print("\nAll six files updated successfully.")
    print("Original files saved in enquiry_backup.")
    print("Review changes and test before deployment.")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("UPDATE FAILED:", error)
        raise SystemExit(1)
