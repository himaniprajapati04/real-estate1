import { Link } from "react-router-dom";

export default function Sidebar(){

  return(

    <div style={{
      width:"220px",
      background:"#1e293b",
      color:"white",
      padding:"20px"
    }}>

      <h2>Real Estate</h2>

      <ul style={{listStyle:"none",padding:0}}>

        <li>
          <Link to="/admin" style={{color:"white"}}>
            Dashboard
          </Link>
        </li>

        <li>
          <Link to="/admin/properties" style={{color:"white"}}>
            Properties
          </Link>
        </li>

        <li>
          <Link to="/admin/clients" style={{color:"white"}}>
            Clients
          </Link>
        </li>

        <li>
          <Link to="/admin/watchlist" style={{color:"white"}}>
            Watchlist
          </Link>
        </li>

        <li>
          <Link to="/admin/tickets" style={{color:"white"}}>
            Tickets
          </Link>
        </li>

      </ul>

    </div>

  )

}