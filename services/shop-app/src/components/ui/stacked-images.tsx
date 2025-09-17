import { getCloudinaryUrl } from "@/lib/cloudinary";

interface StackedImagesProps {
  images: Array<{
    url: string;
    alt: string;
  }>;
  maxImages?: number;
  size?: number;
  className?: string;
}

export function StackedImages({ 
  images, 
  maxImages = 3, 
  size = 40, 
  className = "" 
}: StackedImagesProps) {
  const displayImages = images.slice(0, maxImages);
  const rotations = [0, -10, 10]; // Rotation angles for each layer

  return (
    <div className={`relative ${className}`} style={{ width: `${size}px`, height: `${size}px` }}>
      {displayImages.map((image, index) => (
        <div
          key={index}
          className="absolute bg-muted rounded-lg flex items-center justify-center overflow-hidden shadow-sm"
          style={{
            width: `${size}px`,
            height: `${size}px`,
            bottom: "0px",
            right: "0px",
            zIndex: maxImages - index,
            transform: `rotate(${rotations[index] || 0}deg)`,
            transformOrigin: "bottom right",
          }}
        >
          <img
            src={getCloudinaryUrl(
              image.url,
              "c_fit,w_500,h_500,q_auto,f_auto",
            )}
            alt={image.alt}
            className="w-full h-full object-contain"
          />
        </div>
      ))}
    </div>
  );
}