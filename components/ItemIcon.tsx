"use client";

import { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import { getItemSpriteUrls } from "@/lib/items";
import { ItemGlyph } from "@/components/icons/GameIcons";

interface ItemIconProps {
    item: string;
    className?: string;
    size?: number;
}

function ItemImage({ item, urls, size, className }: { item: string; urls: string[]; size: number; className: string }) {
    const [srcIndex, setSrcIndex] = useState(0);
    const [allFailed, setAllFailed] = useState(false);

    const handleError = useCallback(() => {
        if (srcIndex < urls.length - 1) {
            setSrcIndex((prev) => prev + 1);
        } else {
            setAllFailed(true);
        }
    }, [srcIndex, urls.length]);

    if (allFailed || srcIndex >= urls.length) {
        return (
            <div
                className={`inline-flex items-center justify-center align-middle select-none ${className}`}
                style={{ width: size, height: size }}
                title={item}
            >
                <ItemGlyph width={Math.max(size * 0.8, 12)} height={Math.max(size * 0.8, 12)} />
            </div>
        );
    }

    return (
        <div className={`relative inline-block align-middle select-none ${className}`} style={{ width: size, height: size }}>
            <Image
                src={urls[srcIndex]}
                alt={item}
                fill
                className="object-contain drop-shadow-sm"
                onError={handleError}
                unoptimized
                draggable={false}
            />
        </div>
    );
}

export function ItemIcon({ item, className = "", size = 24 }: ItemIconProps) {
    const urls = useMemo(() => getItemSpriteUrls(item), [item]);

    if (!item || item.toLowerCase() === 'nothing' || item.toLowerCase() === 'no item') {
        return null;
    }

    return (
        <ItemImage
            key={`${item}-${urls[0]}`}
            item={item}
            urls={urls}
            size={size}
            className={className}
        />
    );
}