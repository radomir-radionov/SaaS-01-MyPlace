type GoogleMapPinProps = {
  className?: string;
};

/** Classic Google Maps–style location pin. */
export function GoogleMapPin({ className }: GoogleMapPinProps) {
  return (
    <svg
      viewBox="0 0 27 43"
      aria-hidden
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#EA4335"
        d="M13.5 0C6.04 0 0 6.04 0 13.5 0 23.63 13.5 43 13.5 43S27 23.63 27 13.5C27 6.04 20.96 0 13.5 0z"
      />
      <circle cx="13.5" cy="13.5" r="5.5" fill="#B31412" />
      <circle cx="13.5" cy="12.5" r="4" fill="#fff" />
    </svg>
  );
}
