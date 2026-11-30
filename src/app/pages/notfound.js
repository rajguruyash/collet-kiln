export function mount(root) {
  root.innerHTML = `
    <section class="empty notfound">
      <p class="stamp">404</p>
      <h1>Nothing on this shelf.</h1>
      <p>The address leads to no lamp we make. The six we do make are all in one place.</p>
      <p><a class="button" href="/collection">See the collection</a></p>
    </section>`;
  return () => {};
}
