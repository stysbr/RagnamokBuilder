<?php
declare(strict_types=1);

namespace Ragnamox\Elements;


if (!defined('ABSPATH')) {
    exit;
}
use Closure;
use Ragnamox\Elements\Catalog\AccordionNestedElement;
use Ragnamox\Elements\Catalog\BackToTopElement;
use Ragnamox\Elements\Catalog\BlockElement;
use Ragnamox\Elements\Catalog\BreadcrumbsElement;
use Ragnamox\Elements\Catalog\ButtonElement;
use Ragnamox\Elements\Catalog\CodeElement;
use Ragnamox\Elements\Catalog\ComponentElement;
use Ragnamox\Elements\Catalog\ContainerElement;
use Ragnamox\Elements\Catalog\CustomHtmlElement;
use Ragnamox\Elements\Catalog\DivElement;
use Ragnamox\Elements\Catalog\DividerElement;
use Ragnamox\Elements\Catalog\DropdownElement;
use Ragnamox\Elements\Catalog\FormElement;
use Ragnamox\Elements\Catalog\Form\FormCheckboxElement;
use Ragnamox\Elements\Catalog\Form\FormFieldGroupElement;
use Ragnamox\Elements\Catalog\Form\FormInputElement;
use Ragnamox\Elements\Catalog\Form\FormRadioElement;
use Ragnamox\Elements\Catalog\Form\FormSelectElement;
use Ragnamox\Elements\Catalog\Form\FormSubmitElement;
use Ragnamox\Elements\Catalog\Form\FormTextareaElement;
use Ragnamox\Elements\Catalog\HeadingElement;
use Ragnamox\Elements\Catalog\IconBoxElement;
use Ragnamox\Elements\Catalog\ImageElement;
use Ragnamox\Elements\Catalog\ImageGalleryElement;
use Ragnamox\Elements\Catalog\ListElement;
use Ragnamox\Elements\Catalog\NavMenuElement;
use Ragnamox\Elements\Catalog\NavNestedElement;
use Ragnamox\Elements\Catalog\OffcanvasElement;
use Ragnamox\Elements\Catalog\PaginationElement;
use Ragnamox\Elements\Catalog\PostContentElement;
use Ragnamox\Elements\Catalog\PostExcerptElement;
use Ragnamox\Elements\Catalog\PostMetaElement;
use Ragnamox\Elements\Catalog\PostTitleElement;
use Ragnamox\Elements\Catalog\RichTextElement;
use Ragnamox\Elements\Catalog\SearchElement;
use Ragnamox\Elements\Catalog\SectionElement;
use Ragnamox\Elements\Catalog\ShortcodeElement;
use Ragnamox\Elements\Catalog\SiteLogoElement;
use Ragnamox\Elements\Catalog\SlotElement;
use Ragnamox\Elements\Catalog\SpacerElement;
use Ragnamox\Elements\Catalog\SvgElement;
use Ragnamox\Elements\Catalog\TabsNestedElement;
use Ragnamox\Elements\Catalog\TemplateElement;
use Ragnamox\Elements\Catalog\TextElement;
use Ragnamox\Elements\Catalog\TextLinkElement;
use Ragnamox\Elements\Catalog\ToggleElement;
use Ragnamox\Elements\Catalog\VideoElement;
use Ragnamox\WooCommerce\WooCatalogBootstrap;

final class ElementCatalogBootstrap
{
    /**
     * @param (Closure(): bool)|null $isDynamicPhpEnabled
     * @param (Closure(): bool)|null $isLazyLoadDisabled
     */
    public static function createDefaultRegistry(
        ?Closure $isDynamicPhpEnabled = null,
        ?CodeSignatureGuard $signatureGuard = null,
        ?Closure $isLazyLoadDisabled = null,
    ): ElementRegistry {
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
            new ImageElement($isLazyLoadDisabled),
            new ImageGalleryElement(),
            new VideoElement(),
            new SvgElement(),
            new ButtonElement(),
            new CustomHtmlElement(),
            new CodeElement($isDynamicPhpEnabled, $signatureGuard),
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
        do_action('ragnamox_register_elements', $registry);

        return $registry;
    }
}
