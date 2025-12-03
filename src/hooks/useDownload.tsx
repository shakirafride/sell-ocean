import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useState } from "react";

export const useDownload = () => {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [isDownloading, setIsDownloading] = useState(false);

    const handleDownload = async (productId: string, productTitle?: string) => {
        // Check if user is authenticated
        if (status === "loading") {
            toast.error("Please wait...");
            return;
        }

        if (!session || !session.user || !session.user.id) {
            toast.error("Please sign in to download");
            router.push("/signin");
            return;
        }

        const userId = session.user.id;

        // Check if user has active subscription
        setIsDownloading(true);
        try {
            const checkResponse = await fetch(`/api/subscription/check?userId=${userId}`);
            const checkData = await checkResponse.json();

            if (!checkData.hasActiveSubscription) {
                toast.error("Please subscribe to download");
                router.push("/pricing");
                return;
            }

            // User has active subscription, record download and proceed
            const response = await fetch("/api/subscription/download", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    userId,
                    productId,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.error || "Download failed");
                return;
            }

            toast.success(`Downloading ${productTitle || "product"}...`);
            window.open(data.fileUrl, "_blank");

            if (data.downloadsRemaining !== -1) {
                toast.success(`${data.downloadsRemaining} downloads remaining this month`);
            }
        } catch (error) {
            console.error("Download error:", error);
            toast.error("Download failed. Please try again.");
        } finally {
            setIsDownloading(false);
        }
    };

    return { handleDownload, isDownloading };
};
