const choices={
  A:['Low oak wraparound','Two drawers hide cables and games. The wider top returns along the wall for a tray, books or a lamp.','62 cm at the front · 92 cm at the back · 96 cm deep · ≈42 cm high'],
  B:['Oak side table & bookcase','A fluted drawer and a cubby sit under the projector. Two shallow shelves and a basket put the back wall to work.','48 cm at the front · 94 cm at the back · 104 cm deep · 112 cm high'],
  C:['Tall oak bookcase','Five rows for books and baskets sit above a sliding-door cupboard. The two-drawer projector table rolls forward for access.','Bookcase 96 × 20 × 212 cm · Rolling table 48 × 60 × 42 cm'],
  D:['L-shaped oak shelves','Three softly lit shelves wrap around the corner and stop short of the curtain. A fluted drawer and basket hide smaller items.','104 cm across · 84 cm return · Top shelf 149 cm high'],
  0:['Projector stand','The existing model places the projector on a small pedestal beside the sofa arm.','44 cm wide · 40 cm deep · ≈42 cm high']
};
const details={
 C:{
  plan:'The 60 cm table and 20 cm bookcase leave a 24 cm gap between them. Roll the table forward to reach the cupboard.',
  open:'A shallow sliding-door cupboard holds small boxes. Keep everyday items in the two drawers to avoid moving the projector table.',
  room:'Locking casters let the table move when the projector is off. A discreet floor mark would help you realign the lens.',
  wide:'The 20 cm deep bookcase suits paperbacks and small boxes. Keep larger items in the deeper drawers beside the sofa.'
 },
 D:{
  plan:'Each shelf is 24 cm deep across the back and about 22 cm deep along the side. The return ends about 20 cm before the gathered curtain in the model.',
  open:'Use the drawer for cables and controllers, the open cubby for books and the basket for spare accessories.',
  room:'The 50 cm wide table joins the low cabinet behind it. A cable opening keeps the projector lead off the floor.',
  wide:'Three rounded oak shelves turn onto the side wall. The top shelf sits 63 cm lower than the top of the tall bookcase.'
 }
};
const names={place:'Front view',finish:'Detail',angle:'From the sofa',wall:'Across the room',whole:'Salón floor plan',service:'Radiator access',reverse:'From the curtain',full:'Sofa corner',room:'Projector table detail',open:'With the drawer open',plan:'Plan with approximate dimensions',wide:'Across the room'};
function radiatorCopy(id){
 const far=farRight(id),skin=hasScreen(id);
 const position=far?'Far right':'Centered';
 const finish=skin?'Removable oak screen':'Exposed white radiator';
 const size=skin?'110 cm screen':'100 cm radiator';
 const gaps=far?(skin?'121 cm by the sofa · 20 cm at the wall':'126 cm by the sofa · 25 cm at the wall'):(skin?'About 70 cm on each side':'About 75 cm on each side');
 let copy=far?'Closer to the kitchen doorway, with a longer stretch of empty wall beside the sofa.':'The radiator sits midway between the sofa arm and the end wall. Its center is about 125 cm from the corner.';
 if(finishes())copy=skin?'A lift-off panel repeats the oak drawer fronts. The top and sides stay open, with the valve on the outside.':'The white fins blend into the plaster. Leaving the radiator exposed keeps the valve accessible and adds no extra depth.';
 if(view==='whole')copy=(far?'The radiator moves toward the kitchen doorway.':'The unit is centered in the available span.')+' The '+(skin?'screen':'radiator')+' leaves about '+(skin?'128':'137')+' cm to the table edge with the chairs in the modeled positions.';
 if(view==='finish'&&!finishes())copy=(far?'At the kitchen end. ':'At the midpoint. ')+(skin?'The removable front stands about 9 cm beyond the radiator face.':'White enamel with the valve at the sofa end. The pipe positions are illustrative.');
 if(view==='wall') copy='The same L-shaped bookcase sits at the curtain end. '+(skin?'The oak screen repeats its fluted fronts across the room.':'The exposed white radiator leaves the oak bookcase as the main accent.');
 return [finishes()?finish:position,copy,size+' · '+gaps];
}
function plusCopy(id){
 const moved=atRight(id),inside=stowed(id);
 const place=moved?'Keep the corner clear':'Keep the radiator in place';
 const title=isPair()?(inside?'Projector tucked away':'Projector extended'):place;
 const sizes=moved?'96 × 50 × 75 cm bookcase · 104 × 84 cm L shelves':'96 × 50 × 75 cm bookcase · 150 × 84 cm L shelves';
 const caption={
  full: isPair() ? (inside?'The projector and remote slide into a softly lit bay beside the books. Three fluted drawers hold smaller items.':'The shelf moves 44 cm into the room. The lens sits 50 cm above the floor, '+(moved?'4.60 m':'3.87 m')+' from the projection wall.') :
   (moved?'The sofa returns to the wall and the lowest L-shaped shelf forms the top of the bookcase. The cabinet sits 73 cm farther back.':'The bookcase stands 73 cm in front of the radiator. The sofa moves 35 cm toward the fireplace and 46 cm toward the dining area.'),
  service: moved?'The exposed radiator sits midway between the sofa and the end wall. Check the route for the new pipes and the swing of the kitchen door.':'The bookcase sits forward of the radiator. The lowest shelf starts 38 cm above its estimated top. Confirm access and heat clearance on site.',
  whole: moved?'The radiator moves to the dining end. The 137 cm dimension runs to the table edge. The sofa ends about 75 cm before the radiator.':'The radiator stays in place. The cabinet and sofa move into the room. The sofa and coffee table are about 67 cm apart.',
  plan:moved?'The base fits between the sofa and the gathered curtain. The lowest L-shaped shelf bridges the space behind it. The upper shelves are hidden in plan.':'The bookcase sits 87 cm off the wall and 73 cm in front of the estimated radiator face. The upper shelves are hidden in plan.',
  open: inside?'The upper drawer holds small accessories. The tray stays in its recess above it.':'The deeper drawer beside the extended shelf holds books. The tray has its own runners above the two shallower drawers.',
  room:inside?'Switch off the projector before sliding it into the bookcase. A cable opening travels with the tray.':'The fully extended tray puts the vents in the open. The throw to the fireplace wall is about '+(moved?'4.60 m.':'3.87 m.'),
  wide:moved?'Moving the radiator frees the wall behind the sofa and the corner beside the curtains.':'The higher shelf clears the modeled radiator. The sofa sits forward and closer to the dining area.',
  reverse:moved?'From the garden doors, the bookcase fits beside the sofa arm. The short return ends before the curtain.':'From the garden doors, the space behind the bookcase separates the radiator from the projector.'
 };
 return [view==='service'&&isPair()?(inside?'Radiator position':'Side view'):title,caption[view],view==='whole'||view==='service'?(moved?'Centered at the dining end · estimated dimensions':'By the curtains · estimated dimensions'):sizes]
}
const headings=['Radiator placement','Radiator finishes','The L-shaped bookcase','Earlier storage designs'];
const zoomLabel="Enlarge";
const terms=['Enter a valid size in each required field.','No gap',' cm overlap','Centered','Gap on each side','Screen gap per side','Radiator to table','Axis from end wall','Far right','Gap to sofa','Gap to end wall','Screen to end wall','Current corner','Gap to bookcase','Gap to sofa end','Gap to low shelf'];
