<?php
declare(strict_types=1);

namespace Ragnamok\Elements;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Elements\Catalog\AccordionNestedElement;
use Ragnamok\Elements\Catalog\BackToTopElement;
use Ragnamok\Elements\Catalog\BlockElement;
use Ragnamok\Elements\Catalog\BreadcrumbsElement;
use Ragnamok\Elements\Catalog\ButtonElement;
use Ragnamok\Elements\Catalog\CodeElement;
use Ragnamok\Elements\Catalog\ComponentElement;
use Ragnamok\Elements\Catalog\ContainerElement;
use Ragnamok\Elements\Catalog\CustomHtmlElement;
use Ragnamok\Elements\Catalog\DivElement;
use Ragnamok\Elements\Catalog\DividerElement;
use Ragnamok\Elements\Catalog\DropdownElement;
use Ragnamok\Elements\Catalog\FormElement;
use Ragnamok\Elements\Catalog\Form\FormCheckboxElement;
use Ragnamok\Elements\Catalog\Form\FormFieldGroupElement;
use Ragnamok\Elements\Catalog\Form\FormInputElement;
use Ragnamok\Elements\Catalog\Form\FormRadioElement;
use Ragnamok\Elements\Catalog\Form\FormSelectElement;
use Ragnamok\Elements\Catalog\Form\FormSubmitElement;
use Ragnamok\Elements\Catalog\Form\FormTextareaElement;
use Ragnamok\Elements\Catalog\HeadingElement;
use Ragnamok\Elements\Catalog\IconBoxElement;
use Ragnamok\Elements\Catalog\ImageElement;
use Ragnamok\Elements\Catalog\ImageGalleryElement;
use Ragnamok\Elements\Catalog\ListElement;
use Ragnamok\Elements\Catalog\NavMenuElement;
use Ragnamok\Elements\Catalog\NavNestedElement;
use Ragnamok\Elements\Catalog\OffcanvasElement;
use Ragnamok\Elements\Catalog\PaginationElement;
use Ragnamok\Elements\Catalog\PostContentElement;
use Ragnamok\Elements\Catalog\PostExcerptElement;
use Ragnamok\Elements\Catalog\PostMetaElement;
use Ragnamok\Elements\Catalog\PostTitleElement;
use Ragnamok\Elements\Catalog\RichTextElement;
use Ragnamok\Elements\Catalog\SearchElement;
use Ragnamok\Elements\Catalog\SectionElement;
use Ragnamok\Elements\Catalog\ShortcodeElement;
use Ragnamok\Elements\Catalog\SiteLogoElement;
use Ragnamok\Elements\Catalog\SlotElement;
use Ragnamok\Elements\Catalog\SpacerElement;
use Ragnamok\Elements\Catalog\SvgElement;
use Ragnamok\Elements\Catalog\TabsNestedElement;
use Ragnamok\Elements\Catalog\TemplateElement;
use Ragnamok\Elements\Catalog\TextElement;
use Ragnamok\Elements\Catalog\TextLinkElement;
use Ragnamok\Elements\Catalog\ToggleElement;
use Ragnamok\Elements\Catalog\VideoElement;
use Ragnamok\WooCommerce\WooCatalogBootstrap;

final class ElementCatalogBootstrap
{
    public static function createDefaultRegistry(): ElementRegistry
    {
        $registry = new ElementRegistry();

        $defaults = [
            new SectionElement(),
            new ContainerElement(),
            new BlockElement(),
            new DivElement(),
            new SlotElement(),
            new HeadingElement(),
            new TextElement(),
            new RichTextElement(),
            new TextLinkElement(),
            new DividerElement(),
            new SpacerElement(),
            new IconBoxElement(),
            new ListElement(),
            new ImageElement(),
            new ImageGalleryElement(),
            new VideoElement(),
            new SvgElement(),
            new ButtonElement(),
            new CustomHtmlElement(),
            new CodeElement(),
            new ShortcodeElement(),
            new TemplateElement(),
            new ComponentElement(),
            new AccordionNestedElement(),
            new TabsNestedElement(),
            new OffcanvasElement(),
            new DropdownElement(),
            new ToggleElement(),
            new BackToTopElement(),
            new SiteLogoElement(),
            new NavMenuElement(),
            new NavNestedElement(),
            new FormElement(),
            new FormFieldGroupElement(),
            new FormInputElement(),
            new FormTextareaElement(),
            new FormSelectElement(),
            new FormCheckboxElement(),
            new FormRadioElement(),
            new FormSubmitElement(),
            new SearchElement(),
            new BreadcrumbsElement(),
            new PostTitleElement(),
            new PostMetaElement(),
            new PostContentElement(),
            new PostExcerptElement(),
            new PaginationElement(),
        ];

        foreach ($defaults as $element) {
            $registry->register($element);
        }

        WooCatalogBootstrap::registerInto($registry);
        do_action('ragnamok_register_elements', $registry);

        return $registry;
    }
}
