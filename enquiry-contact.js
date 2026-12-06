
import intlTelInput from
    "https://cdn.jsdelivr.net/npm/intl-tel-input@25.3.1/+esm";

export function setupEnquiryContact(form, prefix) {

    const phoneInput = form.querySelector(
        "#" + prefix + "-contact"
    );

    const countryInput = form.querySelector(
        "#" + prefix + "-country"
    );

    if (!phoneInput) {
        throw new Error("Phone input not found");
    }

    phoneInput.placeholder = "Enter phone number";
    phoneInput.required = true;

    const iti = intlTelInput(phoneInput, {
        initialCountry: "in",
        separateDialCode: true,
        nationalMode: true,
        countrySearch: true,

        loadUtils: () => import(
            "https://cdn.jsdelivr.net/npm/intl-tel-input@25.3.1/build/js/utils.js"
        )
    });

    phoneInput.addEventListener("countrychange", () => {
        phoneInput.setCustomValidity("");
    });

    phoneInput.addEventListener("input", () => {
        phoneInput.setCustomValidity("");
    });

    // Create preferred contact method field.

    const methodContainer = document.createElement("div");

    methodContainer.className =
        prefix === "mr-lp"
            ? "mr-lp-field"
            : "c-field";

    methodContainer.classList.add(
        "enquiry-preferred-contact"
    );

    methodContainer.innerHTML = `
        <label for="${prefix}-preferred-contact">
            How can we contact you?
            <span style="color:#ff0080">*</span>
        </label>

        <select
            id="${prefix}-preferred-contact"
            name="preferredContact"
            class="enquiry-contact-select"
            required
        >
            <option value="">
                Select contact method
            </option>

            <option value="WhatsApp">
                WhatsApp
            </option>

            <option value="Phone Call">
                Phone Call
            </option>

            <option value="Email">
                Email
            </option>

            <option value="Any Method">
                Any of the above
            </option>
        </select>
    `;

    // Remove the separate country field.

    if (countryInput) {

        const countryContainer =
            countryInput.closest(
                ".c-field, .mr-lp-field"
            ) || countryInput;

        countryContainer.replaceWith(
            methodContainer
        );

    } else {

        const emailInput = form.querySelector(
            "#" + prefix + "-email"
        );

        const emailContainer =
            emailInput?.closest(
                ".c-field, .mr-lp-field"
            ) || emailInput;

        if (emailContainer) {
            emailContainer.after(methodContainer);
        } else {
            phoneInput.closest(".iti")
                .after(methodContainer);
        }
    }

    const methodInput = form.querySelector(
        "#" + prefix + "-preferred-contact"
    );

    form.addEventListener("reset", () => {

        setTimeout(() => {
            iti.setCountry("in");
            phoneInput.value = "";
            phoneInput.setCustomValidity("");
            methodInput.value = "";
        }, 0);

    });

    async function read() {

        try {

            await iti.promise;

            const selected =
                iti.getSelectedCountryData();

            if (
                !phoneInput.value.trim() ||
                !iti.isValidNumber()
            ) {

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

            // Save country automatically without
            // displaying a separate country field.

            return {
                contact: iti.getNumber(),
                country: selected.name,
                countryCode: "+" + selected.dialCode,
                countryISO: selected.iso2,
                preferredContact: methodInput.value
            };

        } catch (error) {

            console.error(
                "Phone validation failed:",
                error
            );

            alert(
                "Phone validation could not load. " +
                "Please refresh the page and try again."
            );

            return null;
        }
    }

    return { read, destroy: () => iti.destroy() };
}
