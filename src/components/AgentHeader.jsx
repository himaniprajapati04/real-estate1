export default function AgentHeader(){

const user = JSON.parse(localStorage.getItem("user"));

return(

<div className="header">

<h3>Agent Dashboard</h3>

<div className="profile">
👤 {user?.name || "Agent"}
</div>

</div>

);

}