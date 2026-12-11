<?php

/**
 * MagSec Galaxy Theme - install and uninstall.
 */

use GlpiPlugin\Magsec\Settings;

/**
 * Install: store the default settings, keeping any that already exist.
 */
function plugin_magsec_install(): bool
{
    // The plugin is not active yet, so its classes are not autoloaded.
    require_once __DIR__ . '/src/Settings.php';

    Settings::install();
    return true;
}

/**
 * Uninstall: remove the stored settings.
 */
function plugin_magsec_uninstall(): bool
{
    require_once __DIR__ . '/src/Settings.php';

    Settings::uninstall();
    return true;
}
