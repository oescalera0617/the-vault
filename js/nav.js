// Opens and closes the mobile menu when the hamburger is tapped.
const burger = document.querySelector(".navbar-burger");
const menu = document.getElementById(burger.dataset.target);

burger.addEventListener("click", () => {
  // toggle() adds the class if it's missing and removes it if present,
  // and returns true when the class is now on.
  const isOpen = burger.classList.toggle("is-active");
  menu.classList.toggle("is-active", isOpen);
  burger.setAttribute("aria-expanded", String(isOpen));
});
