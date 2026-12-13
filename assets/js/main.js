// A failed enhancement never removes the static page or the other tools.
for (const path of ['./menu.js', './examples.js', './gallery.js', './studio.js', './extras.js']) {
  import(path).then((module) => module.init()).catch((error) => console.warn(path, error));
}
