import { MenuItem, TextField } from "@mui/material";

export default function AppDropdown({
    label,
    value,
    onChange,
    options = [],
    required = false,
    ...props
}) {
    return (
        <TextField
            select
            fullWidth
            size="small"
            value={value || ""}
            onChange={onChange}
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
            SelectProps={{
                displayEmpty: true,
                ...props.SelectProps
            }}
            sx={{
                width: "100%",
                "& .MuiOutlinedInput-root": {
                    boxSizing: "border-box",
                    transition: "background-color 0.2s ease",

                    // FIXED: Jab dropdown focused ho toh background yellow ho jaye
                    "&.Mui-focused": {
                        backgroundColor: "var(--primary-soft, #eff6ff)"
                    },

                    // 🔥 CRITICAL FIX: Yeh property label ke peeche ki border line ko perfectly cut (hide) kar degi
                    "& legend": {
                        display: "block" // Taaki label jitna bada gap apne aap badd jaye
                    }
                },
                "& .MuiSelect-select": {
                    boxSizing: "border-box"
                },
                // Taaki label ekdum stable rahe aur border ke beech mein kate
                "& .MuiInputLabel-root": {
                    backgroundColor: "transparent"
                },
                ...props.sx
            }}
        >
            <MenuItem value="">
                None
            </MenuItem>

            {options.map((item) => (
                <MenuItem
                    key={item.value}
                    value={item.value}
                >
                    {item.label}
                </MenuItem>
            ))}
        </TextField>
    );
}