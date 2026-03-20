import BuyRent from "../components/BuyRent";
import HeroSlider from "../components/HeroSlider";
import PropertySection from "../components/PropertySection";
import PropertySlider from "../components/PropertySlider";
export default function Home() {
  return (
    <>
      <HeroSlider />
      <BuyRent />
      <PropertySlider/>
      {/* No purpose → shows both Buy & Rent */}
      <PropertySection />
    </>
  );
}