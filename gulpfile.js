var gulp = require("gulp");
var sass = require("gulp-sass")(require("sass"));
sass.compiler = require("sass-embedded");
var sassGlob = require("gulp-sass-glob");
// var browserSyncNormal = require("browser-sync");
var browserSync = require("browser-sync");
var postcss = require("gulp-postcss");
var autoprefixer = require("autoprefixer");
var concat = require("gulp-concat");
var rename = require("gulp-rename");
var uglify = require("gulp-uglify");
var cleanCSS = require("gulp-clean-css");
var purgecss = require("gulp-purgecss");
var connect = require("gulp-connect-php");
const { execSync } = require("child_process");
const { existsSync, mkdirSync, rmSync, writeFileSync } = require("fs");
const path = require("path");
const projectPath = "frick_web.test"; // 👈 make sure to replace 'projectName' with the name of your project folder

// js file paths
var utilJsPath = "main/assets/js"; // util.js path - you may need to update this if including the framework as external node module
var componentsJsPath = "main/assets/js/components/*.js"; // component js files
var scriptsJsPath = "main/assets/js"; //folder for final scripts.js/scripts.min.js files

// css file paths
var cssFolder = "main/assets/css"; // folder for final style.css/style-custom-prop-fallbac.css files
var scssFilesPath = "main/assets/css/**/*.scss"; // scss files to watch

// vendor file paths
var vendorPath = "main/assets/vendor";
var swiperPath = "node_modules/swiper";

function reload(done) {
  browserSync.reload();
  done();
}

/* Gulp watch tasks */
// This task is used to convert the scss to css and compress it.
gulp.task("sass", function () {
  return gulp
    .src(scssFilesPath)
    .pipe(sassGlob({ sassModules: true }))
    .pipe(sass().on("error", sass.logError))
    .pipe(postcss([autoprefixer()]))
    .pipe(gulp.dest(cssFolder))
    .pipe(
      browserSync.reload({
        stream: true,
      })
    )
    .pipe(rename("style.min.css"))
    .pipe(cleanCSS())
    .pipe(gulp.dest(cssFolder))
    .pipe(
      browserSync.reload({
        stream: true,
      })
    );
});
// Copy third-party assets from node_modules to main/assets/vendor
gulp.task("vendor", function () {
  return gulp
    .src([
      swiperPath + "/swiper-bundle.min.js",
      swiperPath + "/swiper-bundle.min.css",
    ])
    .pipe(gulp.dest(vendorPath));
});
// This task is used to combine all js files in a single scripts.min.js.
gulp.task("scripts", function () {
  return gulp
    .src([utilJsPath + "/util.js", componentsJsPath])
    .pipe(concat("scripts.js"))
    .pipe(gulp.dest(scriptsJsPath))
    .pipe(
      browserSync.reload({
        stream: true,
      })
    )
    .pipe(rename("scripts.min.js"))
    .pipe(uglify())
    .pipe(gulp.dest(scriptsJsPath))
    .pipe(
      browserSync.reload({
        stream: true,
      })
    );
});

gulp.task("build", gulp.series(["vendor", "sass", "scripts"]));

// This task is used to reload the project when changes are made to a html/scss/js file.
gulp.task(
  "browserSync",
  gulp.series(function (done) {
    connect.server({}, function () {
      browserSync({
        proxy: projectPath,
        notify: false,
        browser: "firefox",
      });
    });
    done();
  })
);

gulp.task(
  "watch",
  gulp.series(["browserSync", "build"], function () {
    gulp.watch("**/*.php").on("change", function () {
      browserSync.reload();
    });
    gulp.watch("main/*.html", gulp.series(reload));
    gulp.watch("main/assets/css/**/*.scss", gulp.series(["sass"]));
    gulp.watch(componentsJsPath, gulp.series(["scripts"]));
    gulp.watch("package.json", gulp.series(["vendor"]));
    gulp.watch("package-lock.json", gulp.series(["vendor"]));
  })
);

/* Gulp dist task — FTP-ready Kirby bundle (no content/) */
var distFolder = "dist";

gulp.task(
  "dist",
  gulp.series("build", function (done) {
    cleanDist();

    Promise.all([
      copyAppFiles(),
      copySiteFiles(),
      copySitePlaceholders(),
      copyProductionAssets(),
    ])
      .then(function () {
        ensureMediaPlaceholder();
        runComposerInstall();
        console.log("Deploy bundle ready in dist/");
        done();
      })
      .catch(done);
  })
);

function cleanDist() {
  if (existsSync(distFolder)) {
    rmSync(distFolder, { recursive: true, force: true });
  }
  mkdirSync(distFolder, { recursive: true });
}

function copyAppFiles() {
  return new Promise(function (resolve) {
    gulp
      .src(
        [
          "index.php",
          ".htaccess",
          "robots.txt",
          "composer.json",
          "composer.lock",
          "favicon/**",
        ],
        { base: ".", allowEmpty: true }
      )
      .pipe(gulp.dest(distFolder))
      .on("finish", resolve);
  });
}

function copySiteFiles() {
  return new Promise(function (resolve) {
    gulp
      .src(
        [
          "site/**/*",
          "!site/cache/**",
          "!site/sessions/**",
          "!site/accounts/**",
          "!site/plugins/**",
          "!site/config/.license",
        ],
        { base: ".", allowEmpty: true }
      )
      .pipe(gulp.dest(distFolder))
      .on("finish", resolve);
  });
}

function copySitePlaceholders() {
  return new Promise(function (resolve) {
    gulp
      .src(["site/cache/index.html", "site/accounts/index.html"], {
        base: ".",
        allowEmpty: true,
      })
      .pipe(gulp.dest(distFolder))
      .on("finish", resolve);
  });
}

function copyProductionAssets() {
  return Promise.all([copyDistCss(), copyDistJs(), copyDistVendor(), copyDistImages()]);
}

function copyDistCss() {
  return new Promise(function (resolve) {
    gulp
      .src(cssFolder + "/style.css")
      .pipe(
        purgecss({
          content: ["site/**/*.php", scriptsJsPath + "/scripts.js"],
          safelist: {
            standard: [".is-hidden", ".is-visible"],
            deep: [/class$/],
            greedy: [],
          },
          defaultExtractor: (content) =>
            content.match(/[\w-/:%@]+(?<!:)/g) || [],
        })
      )
      .pipe(gulp.dest(distFolder + "/main/assets/css"))
      .on("finish", resolve);
  });
}

function copyDistJs() {
  return new Promise(function (resolve) {
    gulp
      .src(scriptsJsPath + "/scripts.js")
      .pipe(uglify())
      .pipe(gulp.dest(distFolder + "/main/assets/js"))
      .on("finish", resolve);
  });
}

function copyDistVendor() {
  return new Promise(function (resolve) {
    gulp
      .src(vendorPath + "/**", { allowEmpty: true })
      .pipe(gulp.dest(distFolder + "/main/assets/vendor"))
      .on("finish", resolve);
  });
}

function copyDistImages() {
  return new Promise(function (resolve) {
    gulp
      .src("main/assets/image/**", { allowEmpty: true })
      .pipe(gulp.dest(distFolder + "/main/assets/image"))
      .on("finish", resolve);
  });
}

function ensureMediaPlaceholder() {
  var mediaDir = path.join(distFolder, "media");
  mkdirSync(mediaDir, { recursive: true });
  writeFileSync(
    path.join(mediaDir, "index.html"),
    "<!DOCTYPE html><html><body></body></html>\n"
  );
}

function runComposerInstall() {
  execSync("composer install --no-dev --optimize-autoloader --no-interaction", {
    cwd: path.resolve(distFolder),
    stdio: "inherit",
  });
}
