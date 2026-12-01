import { useState } from "react";
import { Outlet } from "react-router-dom";

import Header from "../components/common/Header";
import Sidebar from "../components/common/Sidebar";

export default function MainLayout() {

    const [open, setOpen] = useState(false);

    return (
        <>
            <Header
                onMenuClick={() =>
                    setOpen(!open)
                }
            />

            <Sidebar
                open={open}
                onClose={() =>
                    setOpen(false)
                }
            />

            <div
                style={{
                    marginTop: "70px",
                    padding: "20px"
                }}
            >
                <Outlet />
            </div>
        </>
    );
}