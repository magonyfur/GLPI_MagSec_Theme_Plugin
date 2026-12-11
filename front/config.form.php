<?php

/**
 * MagSec Galaxy Theme - configuration page.
 */

use GlpiPlugin\Magsec\Settings;

if (!defined('GLPI_ROOT')) {
    // GLPI 10 loads its framework from here; GLPI 11 has already done it.
    include('../../../inc/includes.php');
}

Session::checkRight('config', UPDATE);

if (!Plugin::isPluginActive('magsec')) {
    Html::displayNotFoundError();
}

if (isset($_POST['update'])) {
    Settings::save($_POST);
    Session::addMessageAfterRedirect(__('Galaxy theme settings saved.', 'magsec'), true, INFO);
    Html::back();
}

$settings = Settings::get();
$labels   = Settings::labels();
$e        = static fn ($value) => htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');

Html::header(__('Galaxy theme', 'magsec'), '', 'config', 'plugin');

echo '<div class="container-fluid magsec-config">';
echo '<form method="post" action="">';
echo '<div class="card">';
echo '<div class="card-header"><h3 class="card-title">'
    . '<span class="magsec-config-paw" aria-hidden="true"></span> '
    . $e(__('MagSec Galaxy Theme', 'magsec')) . '</h3></div>';
echo '<div class="card-body">';

foreach (array_keys(Settings::SWITCHES) as $name) {
    [$label, $help] = $labels[$name];
    $id = 'magsec_' . $name;
    echo '<div class="mb-3">';
    echo '<label class="form-check form-switch" for="' . $id . '">';
    echo '<input class="form-check-input" type="checkbox" role="switch" id="' . $id
        . '" name="' . $name . '" value="1"' . ($settings[$name] ? ' checked' : '') . '>';
    echo '<span class="form-check-label fw-bold">' . $e($label) . '</span>';
    echo '<span class="form-check-description d-block text-muted">' . $e($help) . '</span>';
    echo '</label>';
    echo '</div>';
}

foreach (Settings::NUMBERS as $name => [$default, $min, $max]) {
    [$label, $help] = $labels[$name];
    $id = 'magsec_' . $name;
    echo '<div class="mb-3" style="max-width: 28rem">';
    echo '<label class="form-label fw-bold mb-0" for="' . $id . '">' . $e($label)
        . ' <output class="badge bg-primary" id="' . $id . '_value" for="' . $id . '">'
        . (int) $settings[$name] . '</output></label>';
    echo '<div class="form-hint text-muted mb-1">' . $e($help) . '</div>';
    echo '<input class="form-range" type="range" id="' . $id . '" name="' . $name
        . '" min="' . $min . '" max="' . $max . '" value="' . (int) $settings[$name]
        . '" oninput="document.getElementById(\'' . $id . '_value\').value = this.value">';
    echo '</div>';
}

echo '<p class="form-hint text-muted mb-0">'
    . $e(__('Everyone sees these settings. Each user can still switch effects off for their own browser with the star button in the top bar, and anyone whose system asks for reduced motion gets no animation.', 'magsec'))
    . '</p>';

echo '</div>';
echo '<div class="card-footer text-end">';
echo '<button type="submit" name="update" value="1" class="btn btn-primary">'
    . '<i class="ti ti-device-floppy me-1"></i>' . $e(_x('button', 'Save')) . '</button>';
echo '</div>';
echo '</div>';
Html::closeForm();
echo '</div>';

Html::footer();
