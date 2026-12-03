import { HomeApp } from "../components/HomeApp";
import { JsonLd } from "../components/JsonLd";
import { pageMetadata } from "../lib/seo";
import {
  HOME_DESCRIPTION,
  HOME_TITLE,
  OG_IMAGE,
  SITE_NAME,
  siteUrl,
} from "../lib/site";

export const metadata = pageMetadata({
  path: "",
  title: HOME_TITLE,
  shareTitle: SITE_NAME,
  description: HOME_DESCRIPTION,
  type: "website",
});

const WEB_APPLICATION = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: siteUrl(),
  description: HOME_DESCRIPTION,
  image: OG_IMAGE.url,
  inLanguage: "ja",
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Web",
  browserRequirements: "JavaScript が有効なブラウザ",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: 0, priceCurrency: "JPY" },
};

export default function Page() {
  return (
    <>
      <JsonLd data={WEB_APPLICATION} />
      <HomeApp />
    </>
  );
}
