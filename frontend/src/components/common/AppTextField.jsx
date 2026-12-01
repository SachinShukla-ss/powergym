import TextField from "@mui/material/TextField";

export default function AppTextField({
    label,
    required = false,
    maxLength,
    readOnly = false,
    disabled = false,
    visible = true,
    ...props
}) {

    if (!visible) {
        return null;
    }

    return (
        <TextField
            fullWidth
            size="small"
            disabled={disabled}
            InputProps={{
                readOnly: readOnly
            }}
            inputProps={{
                maxLength: maxLength
            }}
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
            // --- YAHAN SX PROP ADD KIYA HAI ---
           sx={{
                "& .MuiOutlinedInput-root": {
                    // 1. Jaise hi click ho (Focused), light yellow color lagao
                    "&.Mui-focused": {
                        backgroundColor: "var(--primary-soft, #eff6ff)",
                    }
                },
                ...props.sx
            }}
        />
    );
}