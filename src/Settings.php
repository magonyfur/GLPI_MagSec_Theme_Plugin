<?php

/**
 * MagSec Galaxy Theme - settings, stored in GLPI's own configuration table
 * under the "plugin:magsec" context.
 */

namespace GlpiPlugin\Magsec;

use Config;
use Throwable;

class Settings
{
    public const CONTEXT = 'plugin:magsec';

    /** Switches: name => default (1 on, 0 off). */
    public const SWITCHES = [
        'enabled'        => 1,
        'login_page'     => 1,
        'starfield'      => 1,
        'shooting_stars' => 1,
        'floating_paws'  => 1,
        'click_paws'     => 1,
        'mascot'         => 1,
        'paw_cursor'     => 0,
    ];

    /** Number settings: name => [default, min, max]. */
    public const NUMBERS = [
        'star_density'  => [100, 20, 250],
        'panel_opacity' => [92, 60, 100],
    ];

    /**
     * All settings, with defaults for any that are not stored.
     */
    public static function get(): array
    {
        $stored = [];
        try {
            $stored = Config::getConfigurationValues(self::CONTEXT);
        } catch (Throwable $e) {
            // Database not reachable (install, update): use the defaults.
        }
        return self::normalize($stored);
    }

    /**
     * Keep known keys only, with valid values.
     */
    public static function normalize(array $values): array
    {
        $settings = [];
        foreach (self::SWITCHES as $name => $default) {
            $settings[$name] = array_key_exists($name, $values)
                ? (int) (bool) $values[$name]
                : $default;
        }
        foreach (self::NUMBERS as $name => [$default, $min, $max]) {
            $value = array_key_exists($name, $values) && is_numeric($values[$name])
                ? (int) $values[$name]
                : $default;
            $settings[$name] = max($min, min($max, $value));
        }
        return $settings;
    }

    /**
     * Save the settings posted by the configuration form.
     */
    public static function save(array $input): void
    {
        $values = [];
        foreach (array_keys(self::SWITCHES) as $name) {
            // Unchecked boxes are not posted.
            $values[$name] = empty($input[$name]) ? 0 : 1;
        }
        foreach (array_keys(self::NUMBERS) as $name) {
            if (isset($input[$name])) {
                $values[$name] = $input[$name];
            }
        }
        Config::setConfigurationValues(self::CONTEXT, self::normalize($values));
    }

    /**
     * What the front-end script needs.
     */
    public static function forFrontend(array $settings): array
    {
        return [
            'starfield'      => (bool) $settings['starfield'],
            'shootingStars'  => (bool) $settings['shooting_stars'],
            'floatingPaws'   => (bool) $settings['floating_paws'],
            'clickPaws'      => (bool) $settings['click_paws'],
            'mascot'         => (bool) $settings['mascot'],
            'starDensity'    => $settings['star_density'],
            'panelOpacity'   => $settings['panel_opacity'],
        ];
    }

    public static function install(): void
    {
        $current = [];
        try {
            $current = Config::getConfigurationValues(self::CONTEXT);
        } catch (Throwable $e) {
        }
        Config::setConfigurationValues(self::CONTEXT, self::normalize($current));
    }

    public static function uninstall(): void
    {
        Config::deleteConfigurationValues(
            self::CONTEXT,
            array_merge(array_keys(self::SWITCHES), array_keys(self::NUMBERS))
        );
    }

    /**
     * Labels of the configuration form.
     */
    public static function labels(): array
    {
        return [
            'enabled'        => [__('Galaxy theme', 'magsec'), __('Turn the whole theme on or off.', 'magsec')],
            'login_page'     => [__('Theme the login page', 'magsec'), __('Galaxy background and mascot on the pages shown before login.', 'magsec')],
            'starfield'      => [__('Twinkling starfield', 'magsec'), __('Animated stars behind every page.', 'magsec')],
            'shooting_stars' => [__('Shooting stars', 'magsec'), __('A comet streaks across the sky now and then.', 'magsec')],
            'floating_paws'  => [__('Floating paw prints', 'magsec'), __('Faint paw prints drift slowly through space.', 'magsec')],
            'click_paws'     => [__('Paw burst on click', 'magsec'), __('Little paw prints pop out where you click.', 'magsec')],
            'mascot'         => [__('Nova the space fox', 'magsec'), __('A mascot in the corner who shares tips. Each user can hide her.', 'magsec')],
            'paw_cursor'     => [__('Paw cursor', 'magsec'), __('Replace the mouse pointer with a paw.', 'magsec')],
            'star_density'   => [__('Star density', 'magsec'), __('Stars per screen (20 to 250).', 'magsec')],
            'panel_opacity'  => [__('Panel opacity', 'magsec'), __('How solid content panels are, in percent (60 to 100). Higher is easier to read.', 'magsec')],
        ];
    }
}
