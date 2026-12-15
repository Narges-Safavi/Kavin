import Link from "next/link";
import Icon from "./ui/Icon";
import c from "./Footer.module.css";

const columns = [
  {
    title: "فضاهای تکآن",
    links: [
      ["میز اشتراکی", "/teckon?space=hall"],
      ["دفتر اختصاصی", "/teckon?space=office-1"],
      ["اتاق جلسه", "/teckon?space=meeting"],
      ["سالن کنفرانس", "/teckon?space=conference"],
    ],
  },
  {
    title: "برنامهٔ من",
    links: [
      ["پنل کاربری", "/account"],
      ["رزروهای من", "/bookings"],
      ["عضویت ماهانه", "/account?tab=buy"],
      ["مقایسهٔ هزینه‌ها", "/#membership"],
      ["راهنمای رزرو", "/#guide"],
      ["سؤال‌های متداول", "/faq"],
    ],
  },
  {
    title: "آشنایی با کاوین",
    links: [
      ["داستان کاوین", "/about"],
      ["یک روز در تکآن", "/#life"],
      ["ویدئوی معرفی", "/#teckon-tour"],
      ["نشانی و دسترسی", "/#visit"],
      ["تماس با ما", "/contact"],
    ],
  },
];
export default function Footer() {
  return (
    <footer className={c.footer}>
      <div className="container">
        <div className={c.banner}>
          <div>
            <span>کاوین / تکآن</span>
            <h2>روز کاری بعدی‌ات رو کجا می‌گذرونی؟</h2>
          </div>
          <Link href="/teckon">
            انتخاب فضای کار <Icon name="arrow" />
          </Link>
        </div>
        <div className={c.grid}>
          <div className={c.brand}>
            <Link href="/" aria-label="صفحهٔ اصلی کاوین">
              <svg
                width="44"
                height="44"
                viewBox="0 0 40 40"
                aria-hidden="true"
              >
                <path fill="#9eb87f" d="M1 37V17L9 13V37Z" />
                <path
                  fill="currentColor"
                  d="M14 37V6L23 2V37ZM28 37V12L37 8V37Z"
                />
              </svg>
              کاوین
            </Link>
            <p>
              تهران، ناحیهٔ نوآوری شریف، بلوار جواد اکبری، همکف برج فیناری بانک
              تک
            </p>
            <span>
              <Icon name="clock" size={17} />۸ صبح تا ۱۰ شب
            </span>
          </div>
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3>{col.title}</h3>
              {col.links.map(([text, href]) => (
                <Link key={href} href={href}>
                  {text}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className={c.base}>
          <span>کاوین · رزرو فضای کار اشتراکی</span>
          <a href="#top">برگشت به بالا ↑</a>
        </div>
      </div>
      <svg
        className={c.city}
        viewBox="0 0 1440 150"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="1070" cy="107" r="87" fill="#d8e8b4" />
        <path
          d="M0 128 154 66 242 97 463 22 610 92 754 60 817 84 966 50 1102 97 1272 44 1440 110V150H0Z"
          fill="#356353"
        />
        <path
          d="M0 130 208 101 287 123 530 64 690 111 866 76 982 111 1080 83 1262 109 1440 77V150H0Z"
          fill="#274f41"
        />
        {Array.from({ length: 42 }, (_, i) => {
          const h = 22 + ((i * 29) % 54);
          return (
            <g key={i} transform={`translate(${i * 35} ${151 - h})`}>
              <rect width="36" height={h} fill="#112f27" />
              {Array.from({ length: Math.floor(h / 13) }, (_, row) => (
                <path
                  key={row}
                  d={`M6 ${row * 12 + 7}h6m4 0h3m5 0h5`}
                  stroke={i % 5 === row ? "#bbcd8c" : "#315746"}
                  strokeWidth="4"
                />
              ))}
            </g>
          );
        })}
        <path
          d="M319 139 327 63 315 47 315 40H343V47L331 63 340 142Z"
          fill="#102f26"
        />
        <path d="M329 42V4" stroke="#102f26" strokeWidth="4" />
      </svg>
    </footer>
  );
}
