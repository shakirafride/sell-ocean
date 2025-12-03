import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useState, useEffect } from "react";

interface Product {
    id: string;
    title: string;
    price: string;
}

interface ProductAccess {
    canDownload: boolean;
    hasPurchased: boolean;
    hasSubscription: boolean;
    downloadsRemaining: number;
}

export const useProductPurchase = () => {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [isProcessing, setIsProcessing] = useState(false);
    const [showPurchaseModal, setShowPurchaseModal] = useState(false);
    const [limitReached, setLimitReached] = useState(false);
    const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
    const [productAccess, setProductAccess] = useState<Map<string, ProductAccess>>(new Map());

    // Check access for a product
    const checkProductAccess = async (productId: string): Promise<ProductAccess> => {
        if (!session?.user?.id) {
            return {
                canDownload: false,
                hasPurchased: false,
                hasSubscription: false,
                downloadsRemaining: 0
            };
        }

        try {
            // Check if user purchased this product
            const purchaseResponse = await fetch(
                `/api/payment/check-purchase?userId=${session.user.id}&productId=${productId}`
            );
            const purchaseData = await purchaseResponse.json();

            if (purchaseData.hasPurchased) {
                return {
                    canDownload: true,
                    hasPurchased: true,
                    hasSubscription: false,
                    downloadsRemaining: -1
                };
            }

            // Check subscription status
            const subResponse = await fetch(`/api/subscription/check?userId=${session.user.id}`);
            const subData = await subResponse.json();

            if (subData.hasActiveSubscription) {
                const canDownload = subData.downloadsRemaining === -1 || subData.downloadsRemaining > 0;
                return {
                    canDownload,
                    hasPurchased: false,
                    hasSubscription: true,
                    downloadsRemaining: subData.downloadsRemaining
                };
            }

            return {
                canDownload: false,
                hasPurchased: false,
                hasSubscription: false,
                downloadsRemaining: 0
            };
        } catch (error) {
            console.error("Check access error:", error);
            return {
                canDownload: false,
                hasPurchased: false,
                hasSubscription: false,
                downloadsRemaining: 0
            };
        }
    };

    const handleDownloadClick = async (product: Product) => {
        // Check if user is authenticated
        if (status === "loading") {
            toast.loading("Checking authentication...", { duration: 1000 });
            return;
        }

        if (!session || !session.user || !session.user.id) {
            toast.error("Please sign in to download", {
                icon: "🔒",
                duration: 3000,
            });
            router.push("/signin");
            return;
        }

        const userId = session.user.id;
        setCurrentProduct(product);
        setIsProcessing(true);

        const loadingToast = toast.loading("Checking access...");

        try {
            // Check if user has purchased this specific product
            const purchaseResponse = await fetch(
                `/api/payment/check-purchase?userId=${userId}&productId=${product.id}`
            );
            const purchaseData = await purchaseResponse.json();

            if (purchaseData.hasPurchased) {
                toast.dismiss(loadingToast);
                // User bought this product - download directly
                await downloadProduct(product, userId);
                setIsProcessing(false);
                return;
            }

            // Check if user has active subscription
            const checkResponse = await fetch(`/api/subscription/check?userId=${userId}`);
            const checkData = await checkResponse.json();

            if (!checkData.hasActiveSubscription) {
                toast.dismiss(loadingToast);
                // No subscription - show purchase modal
                toast.error("You need to purchase this product or subscribe to download", {
                    icon: "💳",
                    duration: 4000,
                });
                setLimitReached(false);
                setShowPurchaseModal(true);
                setIsProcessing(false);
                return;
            }

            // Has subscription - try to download
            const response = await fetch("/api/subscription/download", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId, productId: product.id }),
            });

            const data = await response.json();
            toast.dismiss(loadingToast);

            if (!response.ok) {
                // Check if it's a limit reached error
                if (data.error === 'Download limit reached for this billing period') {
                    toast.error("Download limit reached! Purchase individually or upgrade your plan", {
                        icon: "⚠️",
                        duration: 5000,
                    });
                    setLimitReached(true);
                    setShowPurchaseModal(true);
                    setIsProcessing(false);
                    return;
                }

                toast.error(data.error || "Download failed", {
                    icon: "❌",
                    duration: 3000,
                });
                setIsProcessing(false);
                return;
            }

            // Success - download
            toast.success(`Downloading ${product.title}...`, {
                icon: "⬇️",
                duration: 3000,
            });
            
            window.open(data.fileUrl, "_blank");

            if (data.downloadsRemaining !== -1) {
                setTimeout(() => {
                    toast.success(`${data.downloadsRemaining} downloads remaining this month`, {
                        icon: "📊",
                        duration: 4000,
                    });
                }, 1000);
            } else {
                setTimeout(() => {
                    toast.success("Unlimited downloads available!", {
                        icon: "♾️",
                        duration: 3000,
                    });
                }, 1000);
            }

            setIsProcessing(false);
        } catch (error) {
            toast.dismiss(loadingToast);
            console.error("Download error:", error);
            toast.error("Download failed. Please try again.", {
                icon: "❌",
                duration: 3000,
            });
            setIsProcessing(false);
        }
    };

    const downloadProduct = async (product: Product, userId: string) => {
        try {
            // Get product file URL
            const response = await fetch(`/api/products/${product.id}`);
            const data = await response.json();

            if (data.product && data.product.file_url) {
                toast.success(`Downloading ${product.title}...`, {
                    icon: "⬇️",
                    duration: 3000,
                });
                window.open(data.product.file_url, "_blank");
            } else {
                toast.error("File URL not found", {
                    icon: "❌",
                    duration: 3000,
                });
            }
        } catch (error) {
            console.error("Download error:", error);
            toast.error("Download failed. Please try again.", {
                icon: "❌",
                duration: 3000,
            });
        }
    };

    const handlePurchaseProduct = async () => {
        if (!currentProduct || !session?.user?.id) return;

        setIsProcessing(true);
        const loadingToast = toast.loading("Creating payment order...");

        try {
            const response = await fetch("/api/payment/create-product-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    productId: currentProduct.id,
                    productTitle: currentProduct.title,
                    productPrice: currentProduct.price,
                    userId: session.user.id,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to create order");
            }

            toast.dismiss(loadingToast);
            toast.success("Redirecting to payment...", {
                icon: "💳",
                duration: 2000,
            });

            // Redirect to PayPal
            if (data.approvalUrl) {
                setTimeout(() => {
                    window.location.href = data.approvalUrl;
                }, 500);
            } else {
                throw new Error("No approval URL received");
            }
        } catch (error: any) {
            toast.dismiss(loadingToast);
            console.error("Purchase error:", error);
            toast.error(error.message || "Failed to process purchase", {
                icon: "❌",
                duration: 3000,
            });
            setIsProcessing(false);
        }
    };

    const closePurchaseModal = () => {
        setShowPurchaseModal(false);
        setLimitReached(false);
        setCurrentProduct(null);
    };

    return {
        handleDownloadClick,
        handlePurchaseProduct,
        closePurchaseModal,
        showPurchaseModal,
        limitReached,
        currentProduct,
        isProcessing,
        checkProductAccess,
        productAccess,
    };
};
