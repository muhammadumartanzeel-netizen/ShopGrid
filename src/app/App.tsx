/** ShopGrid's original market-canopy and four-cell stock-grid mark. */
export default function ShopGridIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none" aria-hidden="true">
      <defs>
        <linearGradient
          id="shopgrid-tile"
          x1="32"
          y1="0"
          x2="460"
          y2="512"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#8BA66B" />
          <stop offset=".52" stopColor="#5C7C4D" />
          <stop offset="1" stopColor="#2B513D" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" fill="url(#shopgrid-tile)" />
      <path
        d="M139 139C143 126 155 118 169 118H343C357 118 369 126 373 139L393 199C396 208 389 218 379 218H133C123 218 116 208 119 199L139 139Z"
        fill="#F9F7E9"
      />
      <path d="M202 118H222L211 218H187L202 118ZM290 118H310L325 218H301L290 118Z" fill="#648451" />
      <rect x="139" y="244" width="104" height="66" rx="12" fill="#F9F7E9" />
      <rect x="269" y="244" width="104" height="66" rx="12" fill="#F9F7E9" />
      <rect x="139" y="330" width="104" height="66" rx="12" fill="#F9F7E9" />
      <rect x="269" y="330" width="104" height="66" rx="12" fill="#DCCC99" />
    </svg>
  );
}
