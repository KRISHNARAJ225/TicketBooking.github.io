 "use client";

import { useState } from "react";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";
import { MdFlightTakeoff, MdErrorOutline } from "react-icons/md";
import { FaPlane, FaMapMarkerAlt, FaStar, FaUser, FaGlobe, FaChevronDown } from "react-icons/fa";
import { FiClock } from "react-icons/fi";
import { GoogleOAuthProvider, useGoogleLogin } from "@react-oauth/google";
import { RegisterUser } from "../Service";
// Reusable input field component used for all text-like inputs in the registration form
const InputField = ({
    label,
    name,
    type = "text",
    placeholder,
    value,
    error,
    onChange,
    onBlur,
}: {
    label: string;
    name: string;
    type?: string;
    placeholder: string;
    value: string;
    error?: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
}) => (
    <div className="mb-4 w-full">
        <label
            htmlFor={name}
            className="block text-sm font-medium text-slate-700 mb-1"
        >
            {label}
        </label>
        <input
            type={type}
            id={name}
            name={name}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            className={`w-full px-4 py-3 rounded-lg border ${error
                ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                } focus:outline-none focus:ring-2 transition-colors duration-200 bg-white/80 backdrop-blur-sm`}
        />
        {error && (
            <p className="mt-1 text-sm text-red-500">{error}</p>
        )}
    </div>
);


// Core registration form logic and UI (used inside the Google OAuth provider)
function RegistrationInner() {
    // Local form state for all user-entered registration fields
    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
    });

    // Field-level validation errors keyed by field name
    const [errors, setErrors] = useState<Record<string, string>>({});
    // Flag used to disable the submit button and show loading text while "submitting"
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Modal states that control which feedback modal (success / error / google) is displayed
    const [modalState, setModalState] = useState<'none' | 'success' | 'error' | 'google'>('none');
    const [modalMessage, setModalMessage] = useState("");

    // Rules that define what a "strong" password is for this form
    const passwordCriteria = {
        length: formData.password.length >= 8,
        upper: /[A-Z]/.test(formData.password),
        lower: /[a-z]/.test(formData.password),
        number: /[0-9]/.test(formData.password),
        special: /[^A-Za-z0-9]/.test(formData.password),
    };

    // Overall password strength flag (true only if all rules above are satisfied)
    const isPasswordStrong = Object.values(passwordCriteria).every((value) => value);

    // Handle typing inside any input and clear its error once the user starts correcting it
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        // Clear error for the field being typed in
        if (errors[name]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    // Full-form validation that runs when the user presses the Register button
    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        const nameVal = formData.fullName.trim();
        if (!nameVal) {
            newErrors.fullName = "Full Name is required";
        } else if (/[.,_!@#$%^&*()1-9]/.test(nameVal)) {
            newErrors.fullName = "Name cannot contain numbers or special characters like .,_";
        }

        if (!formData.email.trim()) {
            newErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = "Email is invalid";
        }

        // Normalize phone by stripping non-digit characters so formatting like spaces or dashes does not break validation
        const cleanedPhone = formData.phone.replace(/\D/g, "");
        if (!formData.phone.trim()) {
            newErrors.phone = "Phone Number is required";
        } else if (!/^\d{10}$/.test(cleanedPhone)) {
            newErrors.phone = "Phone Number must be 10 digits";
        } else if (/^0{10}$/.test(cleanedPhone)) {
            // Extra validation so a phone number with all zeros like 0000000000 is treated as invalid
            newErrors.phone = "Phone Number cannot be all zeros";
        }

        if (!formData.password) {
            newErrors.password = "Password is required";
        } else if (!isPasswordStrong) {
            // Enforce the same strong password rules shown to the user in the UI
            newErrors.password = "Password must be at least 8 characters and include uppercase, lowercase, number, and special character";
        }

        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = "Passwords do not match";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Field-level validation that runs when a user leaves (blurs) an input field
    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const { name } = e.target;
        const newErrors = { ...errors };

        switch (name) {
            case 'fullName':
                const nameVal = formData.fullName.trim();
                if (!nameVal) {
                    newErrors.fullName = "Full Name is required";
                } else if (/[.,_!@#$%^&*()1-9]/.test(nameVal)) {
                    newErrors.fullName = "Name cannot contain numbers or special characters like .,_";
                } else {
                    delete newErrors.fullName;
                }
                break;
            case 'email':
                if (!formData.email.trim()) {
                    newErrors.email = "Email is required";
                } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
                    newErrors.email = "Email is invalid";
                } else {
                    delete newErrors.email;
                }
                break;
            case 'phone':
                // Reuse the same normalization logic as in the full-form validation for consistency
                const cleanedPhoneOnBlur = formData.phone.replace(/\D/g, "");
                if (!formData.phone.trim()) {
                    newErrors.phone = "Phone Number is required";
                } else if (!/^\d{10}$/.test(cleanedPhoneOnBlur)) {
                    newErrors.phone = "Phone Number must be 10 digits";
                } else if (/^0{10}$/.test(cleanedPhoneOnBlur)) {
                    newErrors.phone = "Phone Number cannot be all zeros";
                } else {
                    delete newErrors.phone;
                }
                break;
            case 'password':
                if (!formData.password) {
                    newErrors.password = "Password is required";
                } else if (!isPasswordStrong) {
                    newErrors.password = "Password must be at least 8 characters and include uppercase, lowercase, number, and special character";
                } else {
                    delete newErrors.password;
                }
                break;
            case 'confirmPassword':
                if (formData.password !== formData.confirmPassword) {
                    newErrors.confirmPassword = "Passwords do not match";
                } else {
                    delete newErrors.confirmPassword;
                }
                break;
            default:
                break;
                
        }

        setErrors(newErrors);
    };

    // Main submit handler that validates the form and sends data to the backend API
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (validateForm()) {
            try {
                setIsSubmitting(true);

                // Try different payload formats to match API expectations
                let payload;
                
                // Try snake_case format first
                payload = {
                    full_name: formData.fullName,
                    email: formData.email,
                    phone: formData.phone,
                    password: formData.password,
                };

                console.log('Sending payload:', payload);
                const response = await RegisterUser(payload);
                console.log('API Response:', response);

                setModalState("success");
                setModalMessage(
                    (response && response.data && response.data.message) ||
                        "Registration successful! Your journey starts here."
                );
            } catch (error: any) {
                console.error('Registration Error:', error);
                console.error('Error Response:', error?.response);
                console.error('Error Data:', error?.response?.data);
                
                // Try alternative payload format if snake_case fails
                if (error?.response?.status === 400) {
                    try {
                        console.log('Trying alternative payload format...');
                        const altPayload = {
                            fullName: formData.fullName,
                            email: formData.email,
                            phone: formData.phone,
                            password: formData.password,
                        };
                        console.log('Alternative payload:', altPayload);
                        const altResponse = await RegisterUser(altPayload);
                        console.log('Alternative API Response:', altResponse);
                        
                        setModalState("success");
                        setModalMessage(
                            (altResponse && altResponse.data && altResponse.data.message) ||
                                "Registration successful! Your journey starts here."
                        );
                    } catch (altError: any) {
                        console.error('Alternative payload also failed:', altError);
                        const apiMessage =
                            altError?.response?.data?.message ||
                            altError?.response?.data?.error ||
                            "Registration failed. Please check your details and try again.";
                        setModalState("error");
                        setModalMessage(apiMessage);
                    }
                } else {
                    const apiMessage =
                        error?.response?.data?.message ||
                        error?.response?.data?.error ||
                        error?.message ||
                        "Registration failed. Please check your details and try again.";
                    setModalState("error");
                    setModalMessage(apiMessage);
                }
            } finally {
                setIsSubmitting(false);
            }
        }
    };

    // Configure the Google Sign-In logic using the react-oauth/google hook
    const googleLogin = useGoogleLogin({
        flow: "implicit",
        onSuccess: async (tokenResponse) => {
            try {
                if ("access_token" in tokenResponse && tokenResponse.access_token) {
                    // Use the returned access token to fetch the user's profile information from Google
                    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                        headers: {
                            Authorization: `Bearer ${tokenResponse.access_token}`,
                        },
                    });

                    if (userInfoRes.ok) {
                        const profile = await userInfoRes.json() as { email?: string; name?: string };
                        // Pre-fill the form with the Google profile information when available
                        setFormData((prev) => ({
                            ...prev,
                            email: profile.email || prev.email,
                            fullName: profile.name || prev.fullName,
                        }));
                        // Show a success-style modal letting the user know Google is connected
                        setModalState("success");
                        setModalMessage("Google account connected. Please verify and complete remaining details.");
                    } else {
                        setModalState("error");
                        setModalMessage("Unable to fetch Google account details. Please try again.");
                    }
                }
            } catch (error) {
                // Handle unexpected network or parsing errors during the Google login flow
                setModalState("error");
                setModalMessage("Google Sign-In failed. Please try again.");
            }
        },
        onError: () => {
            // Show an error modal when the Google popup is closed or login fails
            setModalState("error");
            setModalMessage("Google Sign-In was cancelled or failed.");
        },
    });

    // Entry point when the "Continue with Google" button is clicked
    const handleGoogleLogin = () => {
        setModalState('google');
        setModalMessage("Redirecting to Google Sign-In...");
        googleLogin();
    };

    // Close whichever modal is currently displayed
    const closeModal = () => {
        setModalState('none');
    };

    return (
        <div className="tb-auth-shell">
            {/* Background hero plane flying across the sky (purely visual, no logic) */}
            <div className="tb-bg-plane-hero" aria-hidden="true">
                <FaPlane className="-rotate-6" />
            </div>

            {/* Ultra-Attractive Responsive Grid Layout */}
            <div className="flex flex-col lg:flex-row min-h-screen">
                {/* Left Side - Full width on mobile, 50% on desktop */}
                <div className="w-full lg:w-1/2 relative overflow-hidden order-1 lg:order-1 min-h-[50vh] lg:min-h-screen">
                    {/* Enhanced Background Image */}
                    <div className="absolute inset-0">
                        <img 
                            src="/ticket-hero.png (2).png" 
                            alt="Flight Hero" 
                            className="w-full h-full object-cover transform scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/90 via-purple-900/80 to-orange-800/70">
                            <div className="absolute inset-0 bg-black/60" />
                        </div>
                        
                        {/* Enhanced Mesh Gradient Overlay */}
                        <div className="absolute inset-0">
                            <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500/40 rounded-full blur-3xl animate-blob" />
                            <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/40 rounded-full blur-3xl animate-blob animation-delay-2000" />
                            <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-500/40 rounded-full blur-3xl animate-blob animation-delay-4000" />
                            <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-pink-500/30 rounded-full blur-3xl animate-blob" style={{ animationDelay: '6s' }} />
                        </div>
                    </div>
                    
                    {/* Ultra-Enhanced Animated Elements */}
                    <div className="absolute inset-0">
                        {/* Multiple Floating Planes */}
                        <div className="absolute top-16 left-16 text-white/40 animate-blob" style={{ animationDelay: '0s' }}>
                            <FaPlane className="text-9xl transform rotate-12 drop-shadow-2xl" />
                        </div>
                        <div className="absolute top-32 right-24 text-white/35 animate-blob" style={{ animationDelay: '1.5s' }}>
                            <FaPlane className="text-7xl transform -rotate-6 drop-shadow-2xl" />
                        </div>
                        <div className="absolute bottom-24 left-32 text-white/30 animate-blob" style={{ animationDelay: '3s' }}>
                            <FaPlane className="text-8xl transform rotate-45 drop-shadow-2xl" />
                        </div>
                        <div className="absolute top-1/2 right-16 text-white/25 animate-blob" style={{ animationDelay: '4.5s' }}>
                            <FaPlane className="text-6xl transform rotate-90 drop-shadow-2xl" />
                        </div>
                        
                        {/* Enhanced Spinning Rings */}
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 border-4 border-white/30 rounded-full animate-spin" style={{ animationDuration: '15s' }} />
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-56 h-56 border-2 border-white/20 rounded-full animate-spin" style={{ animationDuration: '25s', animationDirection: 'reverse' }} />
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 border border-white/10 rounded-full animate-spin" style={{ animationDuration: '35s' }} />
                        
                        {/* Floating Particles - Fixed positions for SSR compatibility */}
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
                            const positions = [
                                { top: '10%', left: '15%', delay: '0s', duration: '3s' },
                                { top: '20%', left: '85%', delay: '0.5s', duration: '2.5s' },
                                { top: '30%', left: '25%', delay: '1s', duration: '3.5s' },
                                { top: '40%', left: '75%', delay: '1.5s', duration: '2s' },
                                { top: '50%', left: '35%', delay: '2s', duration: '4s' },
                                { top: '60%', left: '65%', delay: '2.5s', duration: '3s' },
                                { top: '70%', left: '45%', delay: '0.3s', duration: '2.8s' },
                                { top: '80%', left: '55%', delay: '0.8s', duration: '3.2s' },
                                { top: '15%', left: '95%', delay: '1.2s', duration: '2.3s' },
                                { top: '85%', left: '5%', delay: '1.8s', duration: '3.8s' },
                                { top: '25%', left: '40%', delay: '0.6s', duration: '2.6s' },
                                { top: '75%', left: '90%', delay: '2.2s', duration: '3.4s' }
                            ];
                            const pos = positions[i];
                            return (
                                <div
                                    key={i}
                                    className="absolute w-1 h-1 bg-white/60 rounded-full animate-bounce"
                                    style={{
                                        top: pos.top,
                                        left: pos.left,
                                        animationDelay: pos.delay,
                                        animationDuration: pos.duration
                                    }}
                                />
                            );
                        })}
                    </div>
                    
                    {/* Enhanced Content Overlay - Mobile Optimized */}
                    <div className="relative z-10 flex items-center justify-center h-full p-6 lg:p-12">
                        <div className="text-center text-white max-w-2xl">
                            <div className="mb-6 lg:mb-8">
                                <div className="inline-flex items-center justify-center w-20 lg:w-28 h-20 lg:h-28 bg-white/25 backdrop-blur-md rounded-full mb-4 lg:mb-6 animate-pulse">
                                    <FaPlane className="text-3xl lg:text-5xl text-white transform rotate-6" />
                                </div>
                            </div>
                            <h1 className="text-4xl lg:text-8xl font-black mb-4 lg:mb-6 bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent drop-shadow-2xl">
                                Our Wings, Your World
                            </h1>
                            <p className="text-2xl lg:text-4xl font-bold mb-6 lg:mb-10 text-blue-100 drop-shadow-lg">
                                ELEVATE YOUR EXPERIENCE
                            </p>
                            <div className="flex justify-center space-x-2 lg:space-x-4 mb-8 lg:mb-12">
                                {[...Array(7)].map((_, i) => (
                                    <FaStar key={i} className="text-yellow-400 text-2xl lg:text-4xl animate-pulse drop-shadow-lg" style={{ animationDelay: `${i * 0.2}s` }} />
                                ))}
                            </div>
                            <p className="text-lg lg:text-xl text-white/95 leading-relaxed max-w-lg mx-auto drop-shadow-md mb-8 lg:mb-12">
                                Discover the world with premium service and unmatched safety. 
                                Your journey begins with us.
                            </p>
                            
                            {/* Enhanced Statistics - Responsive */}
                            <div className="grid grid-cols-3 gap-4 lg:gap-8 mb-8 lg:mb-12">
                                <div className="text-center transform hover:scale-110 transition-transform">
                                    <div className="text-3xl lg:text-5xl font-black text-white mb-2">150+</div>
                                    <div className="text-xs lg:text-base text-white/90 font-medium">Destinations</div>
                                </div>
                                <div className="text-center transform hover:scale-110 transition-transform">
                                    <div className="text-3xl lg:text-5xl font-black text-white mb-2">7★</div>
                                    <div className="text-xs lg:text-base text-white/90 font-medium">Safety Rating</div>
                                </div>
                                <div className="text-center transform hover:scale-110 transition-transform">
                                    <div className="text-3xl lg:text-5xl font-black text-white mb-2">24/7</div>
                                    <div className="text-xs lg:text-base text-white/90 font-medium">Support</div>
                                </div>
                            </div>
                            
                            {/* Call to Action - Mobile Optimized */}
                            <div className="inline-flex items-center space-x-2 lg:space-x-3 bg-white/20 backdrop-blur-md px-4 lg:px-8 py-2 lg:py-4 rounded-full border border-white/30">
                                <span className="text-sm lg:text-lg font-semibold text-white">Join 1M+ Travelers</span>
                                <FaPlane className="text-white text-lg lg:text-xl animate-bounce" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Ultra-Attractive Grid Separator - Desktop Only */}
                <div className="hidden lg:block absolute left-1/2 top-0 bottom-0 w-12 transform -translate-x-1/2 z-30">
                    {/* Main separator with enhanced glow */}
                    <div className="absolute left-1/2 transform -translate-x-1/2 w-1 h-full bg-gradient-to-b from-transparent via-white/60 to-transparent shadow-2xl" />
                    
                    {/* Enhanced glowing orbs */}
                    <div className="absolute top-1/6 left-1/2 transform -translate-x-1/2 w-8 h-8 bg-white/40 rounded-full blur-lg animate-pulse" />
                    <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 w-10 h-10 bg-blue-400/40 rounded-full blur-xl animate-blob" />
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 w-12 h-12 bg-purple-400/40 rounded-full blur-xl animate-blob" style={{ animationDelay: '1s' }} />
                    <div className="absolute top-2/3 left-1/2 transform -translate-x-1/2 w-10 h-10 bg-orange-400/40 rounded-full blur-xl animate-blob" style={{ animationDelay: '2s' }} />
                    <div className="absolute top-5/6 left-1/2 transform -translate-x-1/2 w-8 h-8 bg-pink-400/40 rounded-full blur-lg animate-pulse" style={{ animationDelay: '3s' }} />
                    
                    {/* Enhanced floating particles - Fixed positions for SSR compatibility */}
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((i) => {
                        const positions = [
                            { top: '5%', delay: '0s', duration: '3s' },
                            { top: '10%', delay: '0.5s', duration: '2.5s' },
                            { top: '15%', delay: '1s', duration: '3.5s' },
                            { top: '20%', delay: '1.5s', duration: '2s' },
                            { top: '25%', delay: '2s', duration: '4s' },
                            { top: '30%', delay: '2.5s', duration: '3s' },
                            { top: '35%', delay: '0.3s', duration: '2.8s' },
                            { top: '40%', delay: '0.8s', duration: '3.2s' },
                            { top: '45%', delay: '1.2s', duration: '2.3s' },
                            { top: '50%', delay: '1.8s', duration: '3.8s' },
                            { top: '55%', delay: '0.6s', duration: '2.6s' },
                            { top: '60%', delay: '2.2s', duration: '3.4s' },
                            { top: '65%', delay: '0.4s', duration: '2.9s' },
                            { top: '70%', delay: '1.4s', duration: '3.1s' },
                            { top: '75%', delay: '1.9s', duration: '2.7s' },
                            { top: '80%', delay: '0.7s', duration: '3.3s' },
                            { top: '85%', delay: '2.3s', duration: '2.4s' },
                            { top: '90%', delay: '1.1s', duration: '3.6s' },
                            { top: '95%', delay: '1.6s', duration: '2.1s' },
                            { top: '7%', delay: '2.8s', duration: '3.7s' }
                        ];
                        const pos = positions[i];
                        return (
                            <div
                                key={i}
                                className="absolute w-1.5 h-1.5 bg-white/80 rounded-full animate-bounce"
                                style={{
                                    top: pos.top,
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    animationDelay: pos.delay,
                                    animationDuration: pos.duration
                                }}
                            />
                        );
                    })}
                    
                    {/* Enhanced light beams */}
                    <div className="absolute inset-0 overflow-hidden">
                        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-48 h-48 bg-gradient-to-br from-white/20 to-transparent rotate-45 animate-pulse" style={{ animationDuration: '3s' }} />
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-48 h-48 bg-gradient-to-tr from-white/20 to-transparent -rotate-45 animate-pulse" style={{ animationDuration: '3s', animationDelay: '1.5s' }} />
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 w-40 h-40 bg-gradient-to-r from-white/15 to-transparent animate-spin" style={{ animationDuration: '20s' }} />
                    </div>
                    
                    {/* Ultra-enhanced central focal point */}
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                        <div className="w-16 h-16 bg-gradient-to-r from-blue-500/40 to-purple-500/40 rounded-full flex items-center justify-center backdrop-blur-sm border-2 border-white/30 shadow-2xl">
                            <div className="w-8 h-8 bg-white/80 rounded-full animate-pulse shadow-lg" />
                        </div>
                    </div>
                </div>

                {/* Right Side - Full width on mobile, 50% on desktop - Enhanced Registration Form */}
                <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 relative z-10 order-2 lg:order-2 min-h-[50vh] lg:min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 lg:bg-transparent">
                    {/* Enhanced background pattern with more attractive whitespace */}
                    <div className="absolute inset-0">
                        <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-white/20 backdrop-blur-sm" />
                        <div className="absolute top-0 left-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl" />
                        <div className="absolute top-0 right-0 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl" />
                        <div className="absolute bottom-0 left-0 w-36 h-36 bg-orange-500/10 rounded-full blur-3xl" />
                        <div className="absolute bottom-0 right-0 w-44 h-44 bg-pink-500/10 rounded-full blur-3xl" />
                    </div>
                    
                    {/* Attractive container with enhanced spacing */}
                    <div className="w-full max-w-lg mx-auto">
                        <section className="tb-auth-card relative">
                            {/* Ultra-enhanced glow effect */}
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/30 to-purple-500/30 rounded-2xl blur-2xl" />
                            <div className="absolute inset-0 bg-gradient-to-br from-pink-500/15 to-transparent rounded-2xl blur-xl" />
                            
                            {/* Decorative border */}
                            <div className="absolute inset-0 rounded-2xl border border-white/30 backdrop-blur-sm" />
                            
                            <div className="tb-auth-card-inner relative p-6 lg:p-8">
                                <div className="mb-6 lg:mb-8">
                                    <div className="flex items-center justify-between">
                                        <div className="tb-auth-brand">
                                            <span className="tb-auth-brand-dot" />
                                            <span className="text-sm lg:text-base">TicketBook</span>
                                        </div>
                                        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                                            <FaPlane className="text-slate-400 -rotate-45" />
                                            <span className="text-xs">Secure registration</span>
                                        </div>
                                    </div>

                                    <h1 className="mt-4 lg:mt-5 text-2xl lg:text-3xl font-semibold text-slate-900 text-center">
                                        Hi there!
                                    </h1>
                                    <p className="mt-1 text-sm text-slate-500 text-center">
                                        Create your account to start booking journeys.
                                    </p>
                                </div>

                                {/* Registration form with enhanced spacing and visual appeal */}
                                <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-2">
                                    <InputField
                                        label="Full Name"
                                        name="fullName"
                                        placeholder="Enter Your FullName"
                                        value={formData.fullName}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={errors.fullName}
                                    />
                                    <InputField
                                        label="Email Address"
                                        name="email"
                                        type="email"
                                        placeholder="Enter Your Email Address..."
                                        value={formData.email}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={errors.email}
                                    />
                                    <InputField
                                        label="Phone Number"
                                        name="phone"
                                        type="tel"
                                        placeholder="Enter Your Phone Number..."
                                        value={formData.phone}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={errors.phone}
                                    />
                                    <InputField
                                        label="Password"
                                        name="password"
                                        type="password"
                                        placeholder="Enter the Password..."
                                        value={formData.password}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={errors.password}
                                    />
                                    <div className="mt-2 mb-4 text-xs bg-white/50 backdrop-blur-sm p-3 rounded-lg border border-white/30">
                                        <p className={formData.password ? (isPasswordStrong ? "text-green-600 font-medium" : "text-red-500 font-medium") : "text-gray-500"}>
                                            {formData.password
                                                ? isPasswordStrong
                                                    ? "Password strength: Strong"
                                                    : "Password strength: Needs improvement"
                                                : "Password must meet all of the rules below:"}
                                        </p>
                                        <ul className="mt-2 space-y-1">
                                            <li className={passwordCriteria.length ? "text-green-600" : "text-red-500"}>
                                                At least 8 characters
                                            </li>
                                            <li className={passwordCriteria.upper ? "text-green-600" : "text-red-500"}>
                                                At least one uppercase letter
                                            </li>
                                            <li className={passwordCriteria.lower ? "text-green-600" : "text-red-500"}>
                                                At least one lowercase letter
                                            </li>
                                            <li className={passwordCriteria.number ? "text-green-600" : "text-red-500"}>
                                                At least one number
                                            </li>
                                            <li className={passwordCriteria.special ? "text-green-600" : "text-red-500"}>
                                                At least one special character
                                            </li>
                                        </ul>
                                    </div>
                                    <InputField
                                        label="Confirm Password"
                                        name="confirmPassword"
                                        type="password"
                                        placeholder="Re-Enter password...."
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={errors.confirmPassword}
                                    />

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className={`${isSubmitting ? "opacity-70 cursor-not-allowed" : ""} tb-auth-primary mt-6 lg:mt-5 w-full`}
                                    >
                                        {isSubmitting ? "Registering..." : "Register"}
                                    </button>
                                </form>

                                <div className="mt-8 lg:mt-7 flex items-center justify-center gap-3">
                                    <div className="flex-1 border-t border-slate-200" />
                                    <span className="text-xs text-slate-400 font-medium bg-white/60 px-3 py-1 rounded-full">OR</span>
                                    <div className="flex-1 border-t border-slate-200" />
                                </div>

                                <button
                                    type="button"
                                    onClick={handleGoogleLogin}
                                    className="mt-6 lg:mt-5 w-full py-3 px-4 flex items-center justify-center space-x-3 bg-white/80 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-white/90 hover:shadow-lg transition-all duration-200 active:scale-[0.98] backdrop-blur-sm"
                                >
                                    <FcGoogle className="text-2xl" />
                                    <span className="text-sm lg:text-base">Continue with Google</span>
                                </button>

                                <p className="mt-8 lg:mt-8 text-center text-sm text-gray-600 bg-white/30 backdrop-blur-sm py-2 rounded-lg">
                                    Already have an account?{" "}
                                    <Link
                                        href="https://3pb7s6xw-3000.inc1.devtunnels.ms/login"
                                        className="font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                                    >
                                        Log in
                                    </Link>
                                </p>
                        </div>
                    </section>
                    </div>
                </div>
            </div>

            {/* Status Modals for success, error, and Google progress states */}
            {modalState !== 'none' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm transition-opacity">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center transform transition-all scale-100 flex flex-col items-center animate-in fade-in zoom-in duration-300">

                        {modalState === 'success' && (
                            <>
                                <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mb-6 relative overflow-hidden ring-8 ring-green-100/50">
                                    <MdFlightTakeoff className="text-green-500 text-6xl absolute" style={{ animation: 'takeoff 2.5s ease-in-out infinite' }} />
                                </div>
                                <h3 className="text-2xl font-bold text-slate-800 mb-2">Welcome Aboard!</h3>
                                <p className="text-slate-600 mb-6">{modalMessage}</p>
                                <Link
                                    href="/login"
                                    className="w-full py-3 px-4 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg shadow-lg transition-colors inline-block"
                                >
                                    Proceed to Login
                                </Link>
                            </>
                        )}

                        {modalState === 'error' && (
                            <>
                                <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mb-6 ring-8 ring-red-100/50">
                                    <MdErrorOutline className="text-red-500 text-6xl animate-bounce" />
                                </div>
                                <h3 className="text-2xl font-bold text-slate-800 mb-2">Registration Failed</h3>
                                <p className="text-slate-600 mb-6">{modalMessage}</p>
                                <button
                                    onClick={closeModal}
                                    className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg shadow-lg transition-colors"
                                >
                                    Try Again
                                </button>
                            </>
                        )}

                        {modalState === 'google' && (
                            <>
                                <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-6">
                                    <FcGoogle className="text-5xl animate-pulse" />
                                </div>
                                <h3 className="text-2xl font-bold text-slate-800 mb-2">Connecting...</h3>
                                <p className="text-slate-600 mb-2">{modalMessage}</p>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
        );
    }

export default function Registration() {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

    if (!clientId) {
        return <RegistrationInner />;
    }

    return (
        <GoogleOAuthProvider clientId={clientId}>
            <RegistrationInner />
        </GoogleOAuthProvider>
    );
}