<?php
declare(strict_types=1);

if (!defined('ABSPATH')) { exit; }
use Ragnamok\Rendering\TemplateDispatcher;

get_header();
TemplateDispatcher::renderTemplate('archive');
get_footer();
