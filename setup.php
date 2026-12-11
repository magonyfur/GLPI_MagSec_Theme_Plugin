<?php

/**
 * MagSec Galaxy Theme - a galaxy and furry themed look for GLPI.
 *
 * The plugin directory MUST be named "magsec" (plugins/magsec).
 */

use Glpi\Plugin\Hooks;
use GlpiPlugin\Magsec\Settings;

define('PLUGIN_MAGSEC_VERSION', '1.0.0');
define('PLUGIN_MAGSEC_MIN_GLPI', '10.0.0');
define('PLUGIN_MAGSEC_MAX_GLPI', '11.0.99');

/**
 * Path of a static asset, as given to the add_css / add_javascript hooks.
 *
 * Static files live in public/. GLPI 11 serves /plugins/magsec/<path> from
 * that folder itself, while GLPI 10 needs the folder in the path.
 */
function plugin_magsec_asset(string $path): string
{
    if (version_compare(GLPI_VERSION, '11.0.0-dev', '>=')) {
        return $path;
    }
    return 'public/' . $path;
}

/**
 * Init the hooks of the plugin.
 */
function plugin_init_magsec(): void
{
    /** @var array $PLUGIN_HOOKS */
    global $PLUGIN_HOOKS;

    $PLUGIN_HOOKS[Hooks::CSRF_COMPLIANT]['magsec'] = true;

    if (!Plugin::isPluginActive('magsec')) {
        return;
    }

    if (Session::haveRight('config', UPDATE)) {
        $PLUGIN_HOOKS[Hooks::CONFIG_PAGE]['magsec'] = 'front/config.form.php';
    }

    $settings = Settings::get();
    if (!$settings['enabled']) {
        return;
    }

    $css = [plugin_magsec_asset('css/magsec.css')];
    if ($settings['paw_cursor']) {
        $css[] = plugin_magsec_asset('css/magsec-cursor.css');
    }
    $js = [plugin_magsec_asset('js/magsec.js')];

    // Settings the front-end script reads, so effects can be switched off
    // from the configuration page without editing any file.
    $meta = [[
        'tag'        => 'meta',
        'properties' => [
            'name'    => 'magsec-config',
            'content' => json_encode(Settings::forFrontend($settings)),
        ],
    ]];

    // Logged-in pages.
    $PLUGIN_HOOKS[Hooks::ADD_CSS]['magsec']        = $css;
    $PLUGIN_HOOKS[Hooks::ADD_JAVASCRIPT]['magsec'] = $js;
    $PLUGIN_HOOKS[Hooks::ADD_HEADER_TAG]['magsec'] = $meta;

    // Login page and other pages shown before login.
    if ($settings['login_page']) {
        $PLUGIN_HOOKS[Hooks::ADD_CSS_ANONYMOUS_PAGE]['magsec']        = $css;
        $PLUGIN_HOOKS[Hooks::ADD_JAVASCRIPT_ANONYMOUS_PAGE]['magsec'] = $js;
        $PLUGIN_HOOKS[Hooks::ADD_HEADER_TAG_ANONYMOUS_PAGE]['magsec'] = $meta;
    }
}

/**
 * Get the name and the version of the plugin.
 */
function plugin_version_magsec(): array
{
    return [
        'name'         => 'MagSec Galaxy Theme',
        'version'      => PLUGIN_MAGSEC_VERSION,
        'author'       => 'MagSec',
        'license'      => 'GPLv3+',
        'homepage'     => 'https://github.com/magonyfur/GLPI_MagSec_Theme_Plugin',
        'requirements' => [
            'glpi' => [
                'min' => PLUGIN_MAGSEC_MIN_GLPI,
                'max' => PLUGIN_MAGSEC_MAX_GLPI,
            ],
        ],
    ];
}

/**
 * Check pre-requisites before install.
 */
function plugin_magsec_check_prerequisites(): bool
{
    return true;
}

/**
 * Check configuration process.
 */
function plugin_magsec_check_config($verbose = false): bool
{
    return true;
}
