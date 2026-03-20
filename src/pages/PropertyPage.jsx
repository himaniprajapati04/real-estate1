import BuyRent from "../components/BuyRent";
import HeroSlider from "../components/HeroSlider";
import FilterBar from "../components/FilterBar";
import PropertySection from "../components/PropertySection";
import Footer from "../components/Footer";

export default function PropertyPage({ purpose, wishlist, setWishlist, cart,setCart}) {
  return (
    <>
      <BuyRent />

      {!purpose && <HeroSlider
  wishlist={wishlist}
  setWishlist={setWishlist}
  cart={cart}
  setCart={setCart}
/>}

      <FilterBar wishlist={wishlist} cart={cart} />
       <PropertySection
          purpose={purpose}
          wishlist={wishlist}
          setWishlist={setWishlist}
          cart={cart}
          setCart={setCart}
      />


      <Footer />
    </>
  );
}


