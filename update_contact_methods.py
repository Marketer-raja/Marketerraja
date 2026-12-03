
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

CSS = '<link rel="stylesheet" href="./enquiry-contact.css">'

IMPORT = (
    'import { setupEnquiryContact } '
    'from "./enquiry-contact.js";'
)


def replace(text, old, new):

    if old not in text:
        raise ValueError("Code not found: " + old[:100])

    return text.replace(old, new, 1)


def regex_replace(text, pattern, replacement):

    text, count = re.subn(
        pattern,
        lambda match: replacement,
        text,
        count=1,
        flags=re.S
    )

    if count != 1:
        raise ValueError("Pattern not found: " + pattern)

    return text


def add_assets(text):

    if CSS not in text:
        text = replace(
            text,
            "</head>",
            CSS + "\n</head>"
        )

    return text


def add_module_import(text):

    return replace(
        text,
        'import { db } from "./firebase-config.js";',
        IMPORT +
        '\nimport { db } from "./firebase-config.js";'
    )


def update_homepage(text):

    text = add_assets(text)
    text = add_module_import(text)

    marker = "// Active form listener setup"

    before, active = text.split(marker, 1)

    before = replace(
        before,
        "name, contact, service, budget, email, country",
        "name, contact, service, budget, email, country, "
        "countryCode, countryISO, preferredContact"
    )

    before = replace(
        before,
        "country: country,",
        """
        country: country,
        countryCode,
        countryISO,
        preferredContact,
        """
    )

    active = replace(
        active,
        "if (enquiryForm) {",
        """
        if (enquiryForm) {

            const contactFields = setupEnquiryContact(
                enquiryForm, "eq"
            );
        """
    )

    active = regex_replace(
        active,
        r"const leadContact = document.*?\.replace"
        r"\(/\[\\s\(\)-\]/g,\s*''\);",
        """
        const contactDetails = await contactFields.read();

        if (!contactDetails) return;

        const leadContact = contactDetails.contact;
        """
    )

    active = regex_replace(
        active,
        r"const leadCountry = document.*?\.value\.trim\(\);",
        "const leadCountry = contactDetails.country;"
    )

    active = replace(
        active,
        "country: leadCountry,",
        """
        country: leadCountry,
        countryCode: contactDetails.countryCode,
        countryISO: contactDetails.countryISO,
        preferredContact: contactDetails.preferredContact,
        """
    )

    active = regex_replace(
        active,
        r"leadEmail,\s*leadCountry\s*\);",
        """
        leadEmail,
        leadCountry,
        contactDetails.countryCode,
        contactDetails.countryISO,
        contactDetails.preferredContact
        );
        """
    )

    return before + marker + active


def update_standard_form(text, prefix):

    text = add_assets(text)
    text = add_module_import(text)

    pattern = (
        r"(const form\s*=\s*document.getElementById"
        r"\('[^']+'\);)"
    )

    text, count = re.subn(
        pattern,
        lambda m: m.group(1) +
        f'\nconst contactFields = '
        f'setupEnquiryContact(form, "{prefix}");',
        text,
        count=1
    )

    if count != 1:
        raise ValueError("Form initializer not found")

    text = regex_replace(
        text,
        rf"const contact\s*=\s*document.getElementById"
        rf"\('{prefix}-contact'\).*?;",
        """
        const contactDetails = await contactFields.read();

        if (!contactDetails) return;

        const contact = contactDetails.contact;
        """
    )

    text = regex_replace(
        text,
        rf"const country\s*=\s*document.getElementById"
        rf"\('{prefix}-country'\).*?;",
        "const country = contactDetails.country;"
    )

    text = replace(
        text,
        "const data = {",
        """
        const data = {
            ...contactDetails,
        """
    )

    return text


def update_popup(text):

    text = IMPORT + "\n" + text

    text = replace(
        text,
        "const form = overlay.querySelector('form');",
        """
        const form = overlay.querySelector('form');

        if (!document.querySelector(
            'link[href="./enquiry-contact.css"]'
        )) {
            const css = document.createElement("link");

            css.rel = "stylesheet";
            css.href = "./enquiry-contact.css";

            document.head.appendChild(css);
        }

        const contactFields = setupEnquiryContact(
            form, "mr-lp"
        );
        """
    )

    text = regex_replace(
        text,
        r"const contact = \$\('mr-lp-contact'\).*?;",
        """
        const contactDetails = await contactFields.read();

        if (!contactDetails) return;

        const contact = contactDetails.contact;
        """
    )

    text = regex_replace(
        text,
        r"const country = \$\('mr-lp-country'\).*?;",
        "const country = contactDetails.country;"
    )

    text = replace(
        text,
        "const data = {",
        """
        const data = {
            ...contactDetails,
        """
    )

    return text


def update_admin(text):

    text = replace(
        text,
        "<th>Contact Options</th>",
        """
        <th>Preferred Contact Method</th>
        <th>Contact Options</th>
        """
    )

    text = replace(
        text,
        "<td>${contactActions(data)}</td>",
        """
        <td>
            ${esc(data.preferredContact || 'Not provided')}
        </td>

        <td>${contactActions(data)}</td>
        """
    )

    text = text.replace(
        'colspan="12"',
        'colspan="13"'
    )

    return text


def main():

    for filename in [
        "enquiry-contact.js",
        "enquiry-contact.css"
    ]:

        if not (ROOT / filename).exists():
            raise FileNotFoundError(filename)

    backup = ROOT / "contact_method_backup"

    if backup.exists():
        raise ValueError(
            "Backup already exists. Check if the "
            "update was previously applied."
        )

    updated = {}

    for filename in FILES:

        path = ROOT / filename

        original = path.read_text(encoding="utf-8")

        if filename == "index.html":
            result = update_homepage(original)

        elif filename == "contact.html":
            result = update_standard_form(original, "ct")

        elif filename in (
            "digital-marketing-course.html",
            "internship.html"
        ):
            result = update_standard_form(original, "cf")

        elif filename == "lead-popup.js":
            result = update_popup(original)

        elif filename == "admin.html":
            result = update_admin(original)

        updated[filename] = result

        print("Prepared:", filename)

    # Write only after every transformation succeeds.
    backup.mkdir()

    for filename in FILES:
        shutil.copy2(ROOT / filename, backup / filename)

    for filename, content in updated.items():

        (ROOT / filename).write_text(
            content,
            encoding="utf-8"
        )

        print("Updated:", filename)

    print("\nAll forms and admin panel updated.")
    print("Original files saved in contact_method_backup.")
    print("Test all forms before pushing to GitHub.")


if __name__ == "__main__":

    try:
        main()

    except Exception as error:

        print("UPDATE FAILED:", error)

        raise SystemExit(1)
