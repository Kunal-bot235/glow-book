'use client';

import React from 'react';

interface RatingDisplayProps {
    rating: number | undefined | null;
    count?: number;
    size?: 'sm' | 'md' | 'lg';
    showStars?: boolean;
}

export function RatingDisplay({ rating, count, size = 'md', showStars = true }: RatingDisplayProps) {
    const validRating = typeof rating === 'number' && !isNaN(rating) ? rating : 0;
    const isNew = validRating === 0 || count === 0;

    const starSizeClass = {
        sm: 'w-3 h-3',
        md: 'w-4 h-4',
        lg: 'w-5 h-5'
    }[size];

    const textSizeClass = {
        sm: 'text-xs',
        md: 'text-sm',
        lg: 'text-base'
    }[size];

    const generateStars = () => {
        const fullStars = Math.floor(validRating);
        const hasHalfStar = validRating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        return (
            <div className="flex items-center gap-[2px]">
                {[...Array(fullStars > 0 ? fullStars : 0)].map((_, i) => (
                    <svg key={`full-${i}`} className={`text-yellow-400 ${starSizeClass} fill-current`} viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                ))}
                {hasHalfStar && (
                    <div className={`relative ${starSizeClass}`}>
                         <svg className={`text-gray-300 ${starSizeClass} fill-current absolute top-0 left-0`} viewBox="0 0 24 24">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                        </svg>
                        <svg className={`text-yellow-400 ${starSizeClass} fill-current absolute top-0 left-0 overflow-hidden w-1/2`} style={{ clipPath: 'inset(0 50% 0 0)' }} viewBox="0 0 24 24">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                        </svg>
                    </div>
                )}
                {[...Array(emptyStars > 0 ? emptyStars : 0)].map((_, i) => (
                    <svg key={`empty-${i}`} className={`text-gray-200 ${starSizeClass} fill-current`} viewBox="0 0 24 24">
                         <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                ))}
            </div>
        );
    };

    if (isNew) {
        return (
            <div className={`flex items-center gap-1 font-medium text-gray-500 ${textSizeClass}`}>
                <svg className={`text-gray-300 ${starSizeClass} fill-current`} viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
                <span>New</span>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded p-0.5 -m-0.5 w-max">
            <div className={`font-semibold text-gray-900 flex items-center gap-1 whitespace-nowrap ${textSizeClass}`}>
                {validRating.toFixed(1)} 
                {showStars && generateStars()}
            </div>
            {count !== undefined && (
                 <span className={`text-gray-500 ml-0.5 whitespace-nowrap ${textSizeClass}`}>({count})</span>
            )}
        </div>
    );
}
