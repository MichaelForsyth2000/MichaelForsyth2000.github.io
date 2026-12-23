// The team timetable. It only appears once all three people have answered.
{
  const week = document.getElementById("week"), heard = document.getElementById("heard");
  const people = [...week.querySelectorAll(".said li")], end = heard.textContent;
  const names = new Intl.ListFormat("en-GB");
  const update = () => {
    const left = people.filter((p) => !p.classList.contains("in")).map((p) => p.querySelector("h3").textContent);
    week.classList.toggle("waiting", left.length > 0);
    heard.textContent = left.length ? `Waiting for ${names.format(left)}.` : `That’s everyone. ${end}`;
  };
  for (const person of people) {
    const button = person.querySelector("button");
    button.hidden = false;
    button.addEventListener("click", () => { person.classList.add("in"); button.disabled = true; update(); });
  }
  week.classList.add("live");
  update();
}
