<?php
declare(strict_types=1);

if (!defined('ABSPATH')) { exit; }
use Ragnamox\Rendering\TemplateDispatcher;

get_header();
TemplateDispatcher::renderTemplate('single');
get_footer();
