import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import SpacesExplorer from "@/components/SpacesExplorer";
import { getSpaces } from "@/lib/spaces";
import { readSpaceFilters } from "@/lib/space-filters";
import styles from "./spaces.module.css";
import catalogStyles from "@/components/SpaceCatalog.module.css";

// فضاها از API می‌آیند، پس صفحه هر بار تازه ساخته می‌شود.
export const dynamic = "force-dynamic";

export default async function SpacesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") params.set(key, value);
  }
  const filters = readSpaceFilters(params);
  const spaces = await getSpaces(filters);
  return (
    <div className={`${styles.page} ${catalogStyles.catalog}`}>
      <div className={`page-top ${styles.header}`}>
        <Container className={styles.headerInner}>
          <PageHeader
            title="یک فضا، هزار امکان."
            description="برای تمرکز، هم‌فکری یا کنار هم بودن؛ فضای مناسب خودت را انتخاب کن."
          />
          <svg className={styles.workspaceSketch} viewBox="0 -60 360 360" fill="none" aria-hidden="true" focusable="false">
            <path d="M128 264C54 248 17 177 30 102C42 20 101 -33 184 -31C273 -30 337 37 332 123C330 211 253 279 156 269" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" opacity=".65" />
            <path d="M87 240C26 195 21 117 44 57C74 -15 157 -44 229 -20" stroke="currentColor" strokeWidth=".8" vectorEffect="non-scaling-stroke" strokeLinecap="round" opacity=".35" />
            <path d="M77 202C35 171 43 90 91 49C142 6 249 14 295 65C337 111 320 194 268 215C215 237 119 231 77 202Z" fill="var(--primary-soft)" />
            <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M163 140V65C163 25 245 25 245 65V140ZM204 37V139M165 87H244" />
              <path d="M66 159Q181 156 300 160M82 160L79 217M283 160L286 215" />
              <path d="M143 155L134 116H193L202 155M130 155H214" />
              <path d="M248 154V137H268V154M268 140C284 137 282 151 269 150" />
              <path d="M96 155L112 108L94 90M81 99L109 82L122 100Z" />
              <path d="M63 155L60 130H80L77 155M70 130V108M70 121C48 122 48 104 70 115M70 113C89 112 90 97 70 105" />
            </g>
            <path d="M259 62L270 55M264 77L281 77M252 49L255 37" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </Container>
      </div>
      <Container className="section explorer-section">
        <SpacesExplorer spaces={spaces} filters={filters} />
      </Container>
    </div>
  );
}
