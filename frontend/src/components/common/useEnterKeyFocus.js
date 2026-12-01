// src/hooks/useEnterKeyFocus.js

export default function useEnterKeyFocus() {
    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            // 1. Address box (textarea) par normal line break hone do
            if (e.target.tagName === "TEXTAREA") return;

            // 2. Agar dropdown khula hai aur list ke option par Enter maara hai, toh click karne do
            if (e.target.getAttribute('role') === 'option') return;

            // 3. Agar focus kisi button par hai, toh Enter se button click hone do
            if (e.target.tagName === "BUTTON") return;

            e.preventDefault(); // Browser ka page reload ya auto-submit behavior roko

            // 🔥 SELECTORS: Isme MUI ka dropdown div (.MuiSelect-select) direct include kiya hai
            const selectors = "input, textarea, button, .MuiSelect-select, [role='combobox']";
            const formElements = Array.from(e.currentTarget.querySelectorAll(selectors));

            // Sirf wahi elements filter karo jo active aur visible hain
            const activeElements = formElements.filter((el) => {
                const isField = !el.disabled && el.tabIndex !== -1;
                // Kuch inputs back-end par hidden hote hain, unhe filter out karo
                const isVisible = el.offsetWidth > 0 || el.offsetHeight > 0 || el.classList.contains('MuiSelect-select');
                return isField && isVisible;
            });

            // Agar user kisi input ke andar hai, toh ho sakta hai uska parent div dynamic ho
            let currentTarget = e.target;
            if (!activeElements.includes(currentTarget)) {
                // Agar actual target list mein nahi hai, toh check karo uska koi closet dropdown wrapper toh nahi hai
                currentTarget = e.target.closest('.MuiSelect-select') || e.target;
            }

            const currentIndex = activeElements.indexOf(currentTarget);

            if (currentIndex !== -1 && currentIndex < activeElements.length - 1) {
                const nextElement = activeElements[currentIndex + 1];

                // Agle element par focus force bhejenge
                if (nextElement) {
                    nextElement.focus();
                    
                    // Trigger dynamic click event agar agla element dropdown div hai taaki select box seamlessly trigger ho jaye (Optional UX)
                    if (nextElement.classList.contains('MuiSelect-select')) {
                        // Agar aap chahte ho ki agle dropdown par jaate hi list automatic khul jaye, toh niche wali line un-comment kar dena:
                        // nextElement.click();
                    }
                }
            }
        }
    };

    return handleKeyDown;
}