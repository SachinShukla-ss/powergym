import Button from "@mui/material/Button";

export default function AppButton({
    text = "",
    visible = true,
    disabled = false,
    onClick,
    color = "primary",
    variant = "contained",
    startIcon,
    endIcon,
    sx = {},
    ...props
}) {

    if (!visible) {
        return null;
    }

    return (
        <Button
            variant={variant}
            color={color}
            disabled={disabled}
            onClick={onClick}
            startIcon={startIcon}
            endIcon={endIcon}
            sx={{
                borderRadius: "10px",
                textTransform: "none",
                fontWeight: 600,
                minHeight: "42px",
                ...sx
            }}
            {...props}
        >
            {text}
        </Button>
    );
}