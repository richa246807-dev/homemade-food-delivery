import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { useEffect, useState } from "react";
import {auth, db } from "@/lib/firebase";
import { doc,setDoc,serverTimestamp, getDoc } from "firebase/firestore";


export const Route = createFileRoute("/parent-sponsor")({
  validateSearch: (search) => ({
    planId: search.planId as string,
  }),
  component: ParentSponsor,
});

function ParentSponsor() {
 
 
  const navigate = useNavigate();
  const { planId } = Route.useSearch();
  const [plan, setPlan] = useState<any>(null);
  const [form, setForm] = useState({
    studentName: "",
    studentPhone: "",
    college: "",
    hostelAddress: "",
  
    duration: "30 Days",
  
    meals: ["Breakfast", "Lunch", "Dinner"],
  
    foodPreference: "Veg",
  
    preferredChef: "AI",
  
    nutritionGoal: "Healthy",
  
    allergies: [] as string[],
  
    instructions: [] as string[],
  
    startDate: "",
  });
  
  useEffect(() => {
    const fetchPlan = async () => {
      const snap = await getDoc(
        doc(db, "parentPlans", planId)
      );
  
      if (snap.exists()) {
        setPlan({
          id: snap.id,
          ...snap.data(),
        });
      }
    };
  
    fetchPlan();
  }, [planId]);


  return (
    <div className="phone-frame flex flex-col bg-background">

      <TopBar title="👨‍👩‍👧 Sponsor Student Meal" />

      {plan && (
  <div className="m-4 rounded-2xl bg-primary/10 p-4">

    <h2 className="font-bold text-lg">
      {plan.title}
    </h2>

    <p className="text-sm">
      ₹{plan.price}
    </p>

    <p className="text-sm">
      🍱 {plan.mealsPerDay} Meals / Day
    </p>

    <p className="text-sm">
      📅 {plan.duration}
    </p>

  </div>
)}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">

        <input
          placeholder="Student Name"
          className="w-full rounded-xl border p-3"
          value={form.studentName}
          onChange={(e) =>
            setForm({
              ...form,
              studentName: e.target.value,
            })
          }
        />

        <input
          placeholder="Student Phone"
          className="w-full rounded-xl border p-3"
          value={form.studentPhone}
          onChange={(e) =>
            setForm({
              ...form,
              studentPhone: e.target.value,
            })
          }
        />

        <input
          placeholder="College Name"
          className="w-full rounded-xl border p-3"
          value={form.college}
          onChange={(e) =>
            setForm({
              ...form,
              college: e.target.value,
            })
          }
        />

<textarea
  placeholder="Hostel / PG Address"
  className="w-full rounded-xl border p-3 h-24"
  value={form.hostelAddress}
  onChange={(e) =>
    setForm({
      ...form,
      hostelAddress: e.target.value,
    })
  }
/>

<div>

<h3 className="mb-3 text-lg font-bold">
Meal Duration
</h3>

<div className="grid grid-cols-3 gap-3">

{[
"7 Days",
"15 Days",
"30 Days",
"60 Days",
"90 Days",
].map((day)=>(

<button
key={day}

type="button"

onClick={()=>
setForm({
...form,
duration:day,
})
}

className={`rounded-xl border p-3 transition ${
form.duration===day
?"bg-primary text-white border-primary"
:"bg-white"
}`}
>

{day}

</button>

))}

</div>

</div>

<div className="mt-6">

<h3 className="mb-3 text-lg font-bold">
Meals Required
</h3>

<div className="flex flex-wrap gap-2">

{[
"Breakfast",
"Lunch",
"Dinner",
].map((meal)=>{

const selected=
form.meals.includes(meal);

return(

<button

key={meal}

type="button"

onClick={()=>{

if(selected){

setForm({

...form,

meals:
form.meals.filter(
(m)=>m!==meal
),

});

}

else{

setForm({

...form,

meals:[
...form.meals,
meal,
],

});

}

}}

className={`rounded-full border px-4 py-2 transition ${
selected
?"bg-green-600 text-white"
:"bg-white"
}`}

>

{meal}

</button>

);

})}

</div>

</div>

<div className="mt-6">

<h3 className="mb-3 text-lg font-bold">
Food Preference
</h3>

<div className="grid grid-cols-2 gap-3">

{[
"Veg",
"Non Veg",
"Jain",
"Satvik",
"High Protein",
"Diabetic",
].map((item)=>(

<button

key={item}

type="button"

onClick={()=>

setForm({

...form,

foodPreference:item,

})

}

className={`rounded-xl border p-3 transition ${
form.foodPreference===item
?"bg-primary text-white"
:"bg-white"
}`}

>

{item}

</button>

))}

</div>

</div>

<div className="mt-6">

  <h3 className="mb-3 text-lg font-bold">
    👨‍🍳 Preferred Chef
  </h3>

  <div className="grid grid-cols-2 gap-3">

    {[
      "AI",
      "Priya Kitchen",
      "Healthy Home",
      "Maa Kitchen",
      "Any Chef",
    ].map((chef) => (

      <button
        key={chef}
        type="button"
        onClick={() =>
          setForm({
            ...form,
            preferredChef: chef,
          })
        }
        className={`rounded-xl border p-3 ${
          form.preferredChef === chef
            ? "bg-primary text-white"
            : "bg-white"
        }`}
      >
        {chef === "AI"
          ? "🤖 AI Choose Best Chef"
          : chef}
      </button>

    ))}

  </div>

</div>

        <input
          type="date"
          className="w-full rounded-xl border p-3"
          value={form.startDate}
          onChange={(e) =>
            setForm({
              ...form,
              startDate: e.target.value,
            })
          }
        />
<div className="mt-5">

<h3 className="mb-3 text-lg font-bold">
  📝 Special Instructions
</h3>

<div className="flex flex-wrap gap-2">

  {[
    "Less Oil",
    "Less Spicy",
    "Low Salt",
    "No Onion",
    "No Garlic",
    "Extra Protein",
    "Extra Roti",
    "Home Style",
  ].map((item) => {

    const selected =
      form.instructions.includes(item);

    return (

      <button
        key={item}
        type="button"

        onClick={() => {

          if (selected) {

            setForm({

              ...form,

              instructions:
                form.instructions.filter(
                  (i) => i !== item
                ),

            });

          } else {

            setForm({

              ...form,

              instructions: [
                ...form.instructions,
                item,
              ],

            });

          }

        }}

        className={`rounded-full border px-4 py-2 ${
          selected
            ? "bg-green-600 text-white"
            : "bg-white"
        }`}

      >

        {item}

      </button>

    );

  })}

</div>

</div>

      </div>

      <div className="p-4 border-t">


      <div className="mb-4 rounded-2xl border bg-primary/5 p-4">

<h3 className="font-bold text-lg">
Review Subscription
</h3>

<p>
👨‍🍳 Chef :
{form.preferredChef}
</p>

<p>
📝 Instructions :
{
  form.instructions.length > 0
    ? form.instructions.join(", ")
    : "None"
}
</p>
<p>
Plan :
{plan?.title}
</p>

<p>
Duration :
{form.duration}
</p>

<p>
Meals :
{form.meals.join(", ")}
</p>

<p>
Food :
{form.foodPreference}
</p>

<p className="font-bold mt-2">
₹{plan?.price}
</p>

</div>

<button
  onClick={async () => {

    const user = auth.currentUser;

    if (!user) {
      alert("Please Login First");
      return;
    }

    await setDoc(
      doc(db, "parentDrafts", user.uid),
      {
        userId: user.uid,

        planId: plan.id,

        studentName: form.studentName,

        studentPhone: form.studentPhone,

        college: form.college,

        hostelAddress: form.hostelAddress,

        duration: form.duration,

        meals: form.meals,

        foodPreference: form.foodPreference,

        preferredChefId: "",

        preferredChefName: "",

        selectedMenus: [],

        instructions: form.instructions,

        startDate: form.startDate,

        totalPrice: 0,

        status: "draft",

        updatedAt: serverTimestamp(),
      }
    );

    navigate({
      to: "/parent-chefs",
    });

  }}
  className="h-12 w-full rounded-xl bg-primary text-white font-semibold"
>
  Continue 
</button>


      </div>

    </div>
  );
}