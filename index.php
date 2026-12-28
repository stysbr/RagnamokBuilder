<?php
declare(strict_types=1);

if (!defined('ABSPATH')) { exit; }
use Ragnamox\Rendering\TemplateDispatcher;

get_header();
TemplateDispatcher::renderTemplate('index');
get_footer();
