<?php

$slideshow = [
    'format' => 'webp',
    'quality' => 82,
    'widths' => [600, 1000, 1400, 1800],
    'defaultWidth' => 1000,
    'maxWidth' => 1600,
];

$slideshowHq = [
    'format' => 'webp',
    'quality' => 90,
    'widths' => [800, 1400, 2000, 2800],
    'defaultWidth' => 1400,
    'maxWidth' => 2800,
];

$slideshowSrcset = fn (array $config) => array_combine(
    array_map(fn (int $width) => "{$width}w", $config['widths']),
    array_map(
        fn (int $width) => [
            'width' => $width,
            'format' => $config['format'],
            'quality' => $config['quality'],
        ],
        $config['widths']
    )
);

return [
    // debug true only for project.test server
'debug' => $_SERVER['SERVER_NAME'] === 'project.test' ? true : false,

'thumbs' => [
    'presets' => [
        'slideshow' => [
            'format' => $slideshow['format'],
            'quality' => $slideshow['quality'],
            'width' => $slideshow['defaultWidth'],
        ],
        'slideshow-hq' => [
            'format' => $slideshowHq['format'],
            'quality' => $slideshowHq['quality'],
            'width' => $slideshowHq['defaultWidth'],
        ],
    ],
    'srcsets' => [
        'slideshow' => $slideshowSrcset($slideshow),
        'slideshow-hq' => $slideshowSrcset($slideshowHq),
    ],
],

'slideshow' => [
    'standard' => [
        'thumb' => 'slideshow',
        'srcset' => 'slideshow',
        'maxWidth' => $slideshow['maxWidth'],
    ],
    'highResolution' => [
        'thumb' => 'slideshow-hq',
        'srcset' => 'slideshow-hq',
        'maxWidth' => $slideshowHq['maxWidth'],
    ],
],

'routes' => [
    [
        'pattern' => 'sitemap.xml',
        'action'  => function() {
            $pages = site()->pages()->index();
            $ignores = kirby()->option('sitemap.ignore', ['error']);
            // Allow ignore option to include children via 'page/*' syntax
            $ignoresExpanded = [];

            function endsWith($haystack, $needle) {
                $length = strlen($needle);
                return $length > 0 ? substr($haystack, -$length) === $needle : true;
            }

            function startsWith ( $haystack, $needle ) {
                return strpos( $haystack , $needle ) === 0;
              }
            
            foreach ($ignores as $ignore) {
                if (endsWith($ignore, '/*')) {
                $ignore = substr($ignore, 0, -2);
                foreach ($pages as $page) {
                    if (startsWith($page->uri(), $ignore)) {
                    array_push($ignoresExpanded, $page->uri());
                    }
                };
                }
            }
            $ignore = array_merge($ignores, $ignoresExpanded);
            $content = snippet('sitemap', compact('pages', 'ignore'), true);

            return new Kirby\Cms\Response($content, 'application/xml');
        }
    ],
    [
        'pattern' => 'sitemap',
        'action'  => function() {
        return go('sitemap.xml', 301);
        }
    ]
    ],
    'sitemap.ignore' => ['error', 'Shop/*'],
];