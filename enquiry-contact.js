
// Shared international contact fields
// Marketer Raja

import intlTelInput from
    "https://cdn.jsdelivr.net/npm/intl-tel-input@25.3.1/+esm";

export function setupEnquiryContact(form, prefix) {

    const phoneInput = form.querySelector(
        "#" + prefix + "-contact"
    );

    const countryInput = form.querySelector(
        "#" + prefix + "-country"
    );

    if (!phoneInput || !countryInput) {
        throw new Error("Contact fields not found");
    }

    phoneInput.placeholder = "Enter phone number";

    const iti = intlTelInput(phoneInput, {
        initialCountry: "in",
        separateDialCode: true,
        nationalMode: true,
        countrySearch: true,
        loadUtils: () => import(
            "https://cdn.jsdelivr.net/npm/intl-tel-input@25.3.1/build/js/utils.js"
        )
    });

    function syncCountry() {

        const selected = iti.getSelectedCountryData();

        countryInput.value = selected.name || "";

        phoneInput.setCustomValidity("");
    }

    countryInput.readOnly = true;

    countryInput.title =
        "Change your country using the flag next to your phone number";

    phoneInput.addEventListener(
        "countrychange",
        syncCountry
    );

    phoneInput.addEventListener("input", () => {
        phoneInput.setCustomValidity("");
    });

    syncCountry();

    const methodContainer = document.createElement("div");

    methodContainer.className =
        prefix === "mr-lp" ? "mr-lp-field" : "c-field";

    methodContainer.innerHTML = `
        <label for="${prefix}-preferred-contact">
            How can we contact you?
            <span style="color:#ff0080">*</span>
        </label>

        <select
            id="${prefix}-preferred-contact"
            required
            style="
                width:100%;
                padding:12px;
                margin-top:8px;
                background:#030b19;
                color:#ffffff;
                border:1px solid rgba(255,255,255,.2);
                border-radius:4px;
                font-family:inherit;
            "
        >
            <option value="">Select contact method</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Phone Call">Phone Call</option>
            <option value="Email">Email</option>
            <option value="Any Method">Any of the above</option>
        </select>
    `;

    const countryContainer = countryInput.closest(
        ".c-field, .mr-lp-field"
    ) || countryInput;

    countryContainer.after(methodContainer);

    const methodInput = form.querySelector(
        "#" + prefix + "-preferred-contact"
    );

    form.addEventListener("reset", () => {

        setTimeout(() => {
            iti.setCountry("in");
            phoneInput.value = "";
            syncCountry();
        }, 0);

    });

    async function read() {

        await iti.promise;

        const selected = iti.getSelectedCountryData();

        const phoneValid =
            phoneInput.value.trim() !== "" &&
            iti.isValidNumber();

        if (!phoneValid) {

            phoneInput.setCustomValidity(
                "Please enter a valid phone number."
            );

            phoneInput.reportValidity();

            return null;
        }

        phoneInput.setCustomValidity("");

        if (!methodInput.value) {

            methodInput.reportValidity();

            return null;
        }

        return {
            contact: iti.getNumber(),
            country: selected.name,
            countryCode: "+" + selected.dialCode,
            countryISO: selected.iso2,
            preferredContact: methodInput.value
        };
    }

    return { read };
}
