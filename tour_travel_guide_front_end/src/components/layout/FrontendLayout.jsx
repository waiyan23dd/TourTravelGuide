import Navbar from "./Navbar";
import { Outlet } from "react-router-dom";
import TravelChatbot from "../chatbot/TravelChatbot";
import Footer from "./Footer";
const FrontendLayout = () => {
    return (
        <>
            <Navbar />

            <main>
                <Outlet />
            </main>
            <TravelChatbot></TravelChatbot>
        
        </>
    );
};

export default FrontendLayout;