'use client';

import React, { useState } from 'react';

interface RatingDialogProps {
    bookingId: string;
    toUserId: string; // The person being rated
    toUserName?: string;
    isStylistRatingCustomer?: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const COMMON_TAGS = [
    "Polite",
    "Clean Environment",
    "On Time",
    "Great Service",
    "Professional",
    "Highly Recommended"
];

export function RatingDialog({ bookingId, toUserId, toUserName, isStylistRatingCustomer, onClose, onSuccess }: RatingDialogProps) {
    const [rating, setRating] = useState<number>(0);
    const [hover, setHover] = useState<number>(0);
    const [review, setReview] = useState('');
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const toggleTag = (tag: string) => {
        if (selectedTags.includes(tag)) {
            setSelectedTags(selectedTags.filter(t => t !== tag));
        } else {
            setSelectedTags([...selectedTags, tag]);
        }
    };

    const submitRating = async () => {
        if (rating === 0) {
            setError('Please select a rating.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const token = localStorage.getItem('token');
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:3001'}/api/ratings`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        bookingId,
                        toUserId,
                        rating,
                        reviewText: review,
                        tags: selectedTags
                    })
                }
            );

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || 'Failed to submit rating. Please try again.');
            }

            setSuccessMsg(`You have successfully rated ${toUserName || 'them'} ${rating} stars!`);
            onSuccess();
            setTimeout(() => {
                onClose();
            }, 2000);
        } catch (err: any) {
            console.error('Rating error:', err);
            setError(err.message || 'Failed to submit rating. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (successMsg) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
                    <div className="p-8 text-center flex flex-col items-center">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 text-green-600">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Thank You!</h2>
                        <p className="text-gray-500">{successMsg}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                <div className="p-6 sm:p-8 flex flex-col gap-6">
                    {/* Header */}
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold text-gray-900">
                            {isStylistRatingCustomer ? `Rate ${toUserName || 'Customer'}` : 'Rate your experience'}
                        </h2>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Stars */}
                    <div className="flex flex-col items-center gap-2">
                        <div className="flex justify-center gap-3">
                            {[1, 2, 3, 4, 5].map(star => (
                                <button
                                    key={star}
                                    type="button"
                                    className="focus:outline-none transition-transform hover:scale-110"
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHover(star)}
                                    onMouseLeave={() => setHover(0)}
                                >
                                    <svg
                                        className={`w-10 h-10 transition-all duration-200 ${star <= (hover || rating)
                                            ? "text-yellow-400 fill-current"
                                            : "text-gray-200 fill-current hover:text-gray-300"
                                            }`}
                                        viewBox="0 0 24 24"
                                    >
                                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                    </svg>
                                </button>
                            ))}
                        </div>
                        <span className="text-sm text-gray-500 font-medium">
                            {rating === 0 ? "Tap to rate" : ["Terrible", "Bad", "Okay", "Good", "Excellent"][rating - 1]}
                        </span>
                    </div>

                    {/* Tags Section */}
                    {!isStylistRatingCustomer && (
                        <>
                            <div className="flex flex-col gap-3 mt-2">
                                <label className="text-base font-semibold text-gray-800">What went well? <span className="text-gray-400 font-normal text-xs ml-1">(Optional)</span></label>
                                <div className="flex flex-wrap gap-2.5">
                                    {COMMON_TAGS.map(tag => (
                                        <button
                                            key={tag}
                                            onClick={() => toggleTag(tag)}
                                            className={`px-4 py-2.5 rounded-full text-sm font-bold tracking-wide transition-all ${selectedTags.includes(tag)
                                                ? "bg-rose-100 text-rose-700 ring-2 ring-inset ring-rose-300 shadow-sm transform scale-[1.02]"
                                                : "bg-gray-50 text-gray-600 ring-1 ring-inset ring-gray-200 hover:bg-gray-100 hover:text-gray-900"
                                                }`}
                                        >
                                            {tag}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Review textarea */}
                            <div className="flex flex-col gap-3">
                                <label className="text-base font-semibold text-gray-800">Write a review <span className="text-gray-400 font-normal text-xs ml-1">(Optional)</span></label>
                                <textarea
                                    className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-transparent bg-gray-50 text-base resize-none"
                                    rows={6}
                                    placeholder="Tell us about your experience in detail..."
                                    value={review}
                                    onChange={(e) => setReview(e.target.value)}
                                />
                            </div>
                        </>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm flex items-center gap-2">
                            <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            {error}
                        </div>
                    )}

                    {/* Submit button */}
                    <button
                        onClick={submitRating}
                        disabled={loading || rating === 0}
                        className="w-full py-5 px-4 text-xl bg-rose-600 hover:bg-rose-700 shadow-sm hover:shadow-md text-white rounded-2xl font-bold tracking-wide transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
                    >
                        {loading ? (
                            <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                        ) : "Submit Rating"}
                    </button>

                </div>
            </div>
        </div>
    );
}
