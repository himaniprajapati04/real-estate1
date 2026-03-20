import HeroSlider from "../components/HeroSlider";
import BuyRent from "../components/BuyRent";
import FilterBar from "../components/FilterBar";

import PropertySection from "../components/PropertySection";

export default function Rent({ wishlist, setWishlist, cart, setCart }) {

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

      <h1 className="page-title">Rent Properties</h1>

      <PropertySection
        purpose="rent"
        wishlist={wishlist}
        setWishlist={setWishlist}
        cart={cart}
        setCart={setCart}
      />

    </div>
  );
}