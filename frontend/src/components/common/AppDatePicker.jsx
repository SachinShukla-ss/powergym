import { useState } from "react";
import TextField from "@mui/material/TextField";

export default function AppDatePicker({
    label,
    value,
    onChange,
    required = false,
    ...props
}) {
    // Label ko border ke beech mein rakhne ke liye dynamic type management
    const [focused, setFocused] = useState(false);
    const inputType = value || focused ? "date" : "text";

    return (
        <TextField
            fullWidth
            size="small"
            type={inputType}
            value={value || ""}
            onChange={onChange}
            required={required}
            // Jab text field par click ho toh use date picker bana do
            onFocus={() => setFocused(true)}
            // Jab user bahar click kare aur koi value na ho, toh wapas normal text bana do taaki label beech mein aa jaye
            onBlur={() => setFocused(false)}
            label={
                <>
                    {label}
                    {required && (
                        <span style={{ color: "red" }}>
                            {" *"}
                        </span>
                    )}
                </>
            }
            {...props}
            InputLabelProps={{
                // shrink property ko hata diya taaki label zabardasti upar na chadhne paye
                // Jab tak value nahi hai, label ekdum beech mein line ke sath set rahega
            }}
            sx={{
                width: "100%",
                "& .MuiOutlinedInput-root": {
                    boxSizing: "border-box",
                    "&.Mui-focused": {
                        backgroundColor: "var(--primary-soft, #eff6ff)"
                    }
                }
            }}
        />
    );
}