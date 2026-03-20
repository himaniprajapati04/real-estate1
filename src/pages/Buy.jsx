import HeroSlider from "../components/HeroSlider";
import FilterBar from "../components/FilterBar";
import BuyRent from "../components/BuyRent";
import PropertySection from "../components/PropertySection";

export default function Buy({ wishlist, setWishlist, cart, setCart }) {

  return (
    <div>


      <BuyRent />

      <HeroSlider
        wishlist={wishlist}
        setWishlist={setWishlist}
        cart={cart}
        setCart={setCart}
      />


       

      <FilterBar
        wishlist={wishlist}
        cart={cart}
      />

      <h1 className="page-title">Buy Properties</h1>

      <PropertySection
        purpose="buy"
        wishlist={wishlist}
        setWishlist={setWishlist}
        cart={cart}
        setCart={setCart}
      />

    </div>
  );
}